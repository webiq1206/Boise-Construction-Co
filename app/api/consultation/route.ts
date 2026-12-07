import { NextRequest, NextResponse, after } from "next/server";
import {appendAttributionEvidence} from '@/lib/leadAttribution';
import { createHash } from "crypto";
import { z } from "zod";
import { getUncachableEmailClient } from "@/server/services/emailTransport";
import { SITE_CONFIG } from "@/shared/siteConfig";
import {
  htmlToPlainText,
  getAdminRecipientEmails,
  formatFromAddress,
  getReplyToAddress,
} from "@/server/services/emailLayout";
import {
  buildAdminEmailHtml,
  buildCustomerEmailHtml,
  buildCustomerEmailText,
  buildAdminSubject,
  buildCustomerSubject,
  formatLeadReplyTo,
  type PropertyEnrichment,
} from "@/server/services/consultationEmail";
import type { PropertyProfile } from "@/shared/propertyProfile";
import { consultationBodySchema } from "@/server/services/consultationRequest";
import { forwardToLeadDashboard } from "@/server/services/leadDashboardForward";
import { createDrizzleInquiryIntake } from "@/server/services/inquiryIntake";
import { deliverInquiryChannel, type InquiryDeliveryResult } from "@/server/services/inquiryDelivery";
import { forwardConsultationToP5Intake, type P5BridgeResult } from "@/server/services/p5IntakeBridge";
import { buildConsultationTeamNotes } from "@/server/services/consultationTeamNotes";
import { sendSiteTeamEmail } from "@/server/services/siteTeamEmail";
import { issueDetailsToken } from "@/server/services/consultationDetails";
import { inspectLeadTrap, LeadRequestError, readBoundedJson } from "@/server/services/leadRequestGuard";
import { clientKeyFrom, rateLimit } from "@/lib/rateLimit";
import { buildLeadPropertyRecord, buildLeadNotes } from "@/server/services/leadRecord";

// The body schema lives in server/services/consultationRequest.ts so the full
// request and the "have us call you" callback shape are tested without a database.
const bodySchema = consultationBodySchema;

function deliveryRevisionKey(data: z.infer<typeof bodySchema>): string {
  // This deliberately excludes contact fields and message text: only the
  // project type and the shape of the visitor's note. `estimate: null` stays
  // in the shape so a request hashes as it did before this site's own
  // planning range was retired (29 November 2026).
  const message = data.message?.trim() ?? "";
  const shape = {
    projectType: data.projectType,
    message: { length: message.length, lines: message ? message.split(/\r?\n/).length : 0 },
    estimate: null,
  };
  return createHash("sha256").update(JSON.stringify(shape)).digest("hex");
}

function resendIdempotencyKey(
  inquiryKey: string,
  revisionKey: string,
  channel: string,
  recipient: string,
): string {
  return `consultation-${createHash("sha256")
    .update(`${inquiryKey}:${revisionKey}:${channel}:${recipient}`)
    .digest("hex")}`;
}

function detailsTokenFor(inquiryKey: string): string | undefined {
  try {
    return issueDetailsToken(inquiryKey, process.env.SESSION_SECRET ?? "");
  } catch {
    return undefined;
  }
}

export async function POST(request: NextRequest) {
  try {
    const limit = rateLimit(clientKeyFrom(request.headers, "consultation"), 6, 10 * 60 * 1000);
    if (!limit.ok) {
      return NextResponse.json(
        { message: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }

    const raw = await readBoundedJson(request);
    const parsed = bodySchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid request", errors: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const trap = inspectLeadTrap(data);
    if (trap === "honeypot") {
      // Pretend success so bots do not get feedback, while avoiding all work.
      return NextResponse.json({ success: true, accepted: false });
    }
    if (trap === "too-fast") {
      return NextResponse.json({ message: "Please wait before submitting" }, { status: 429 });
    }

    // A request carries no price. This site's own planning range is retired
    // (owner, 29 November 2026): prices come from the instant estimator.
    const revisionKey = deliveryRevisionKey(data);
    const profile = data.propertyProfile as Record<string, unknown> | null | undefined;

    // Persistence is the admission control: no provider is contacted until the
    // inquiry and its channel state have been durably recorded.
    let intakeResult;
    let intake;
    try {
      intake = createDrizzleInquiryIntake();
      intakeResult = await intake.intake({
        inquiryKey: data.inquiryKey,
        flow: "consultation",
        submissionKind: data.submissionKind,
        deliveryRevisionKey: revisionKey,
        data: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          zip: data.zip || "",
          address: data.address,
          city: (profile?.city as string) || null,
          ...(data.propertyProfile || data.attribution
            ? { propertyProfile: {...data.propertyProfile,_leadAttribution:data.attribution} as unknown as PropertyProfile }
            : {}),
          projectType: data.projectType,
          message: data.message || null,
        },
      });
    } catch (dbErr) {
      console.error("[consultation] Durable intake failed:", dbErr);
      return NextResponse.json({ message: "Inquiry service is temporarily unavailable" }, { status: 503 });
    }

    // Followups update the existing inquiry without changing its delivery state.
    if (data.submissionKind === "followup" && !intakeResult.inserted) {
      return NextResponse.json({
        success: true,
        accepted: true,
        inquiryKey: intakeResult.inquiryKey,
        conversionId: intakeResult.conversionId,
        newInquiry: intakeResult.inserted,
        conversionEligible: intakeResult.conversionEligible,
        detailsToken: detailsTokenFor(intakeResult.inquiryKey),
        delivery: [],
      });
    }

    const crmProfile = (data.propertyProfile as PropertyEnrichment | null) ?? null;

    // HubSpot contact, mapped deal, and the P5 team email live on p5 intake.
    // Only a newly inserted consultation reaches this block. Honeypot,
    // too-fast, intake failure, and the followup-only return above do not.
    let bridge: Promise<P5BridgeResult> | null = null;
    if (intakeResult.inserted) {
      // Started before the deliveries so it overlaps them, and kept alive with
      // after(). The visitor response, the local save, the customer email and
      // the lead-dashboard forward never wait on it and cannot be changed by
      // it. Only this site's own team email waits for its result, further
      // down, and that wait is inside after() too.
      const location = (data.propertyProfile as { city?: string; zip?: string } | null) ?? null;
      // What this site's team email shows and the fields below do not: the
      // dashboard link, the parcel record and how the visitor found the site.
      // Never a price: this site computes none (see consultationTeamNotes.ts).
      let teamNotes: string[] = [];
      try {
        teamNotes = buildConsultationTeamNotes({ profile: crmProfile, attribution: data.attribution });
      } catch (notesErr) {
        console.error("[p5-intake] Team notes could not be built:", notesErr);
      }
      const forwarding = forwardConsultationToP5Intake({
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: data.address,
        city: location?.city,
        zip: data.zip || location?.zip,
        projectType: data.projectType,
        message: data.message,
        inquiryKey: intakeResult.inquiryKey,
        submissionKind: "initial",
        requestKind: data.requestKind,
        preferredContact: data.preferredContact,
        bestTime: data.requestKind === "callback" ? data.bestTimeToCall : undefined,
        teamNotes,
        attribution: data.attribution,
      });
      bridge = forwarding;
      try {
        after(() => forwarding);
      } catch (bridgeErr) {
        console.error("[p5-intake] Could not schedule HubSpot bridge:", bridgeErr);
      }
    }

    // Same complete record as the estimate-gate path, so a lead looks identical
    // in the CRM regardless of which form produced it. Address may be empty when
    // the enquiry is from someone still shopping for a lot.
    const crmLead = {
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      zip: data.zip,
      projectType: data.projectType,
      message: data.message,
      preferredContact: data.preferredContact,
      requestKind: data.requestKind,
    };
    const lead = {
      name: data.name, phone: data.phone, email: data.email, address: data.address,
      zip: data.zip, projectType: data.projectType, message: data.message,
      preferredContact: data.preferredContact, requestKind: data.requestKind,
    };
    const claimedRevisionKey =
      data.submissionKind === "followup" ? null : revisionKey;

    // One team email per request (owner decision, 17 November 2026). The P5
    // team email is the one that stays; this site's own team email is the
    // fallback. Its channel is claimed here, so a repeated submission cannot
    // send a second copy, but nothing is sent until the bridge result is known:
    // sendSiteTeamEmail waits for it, and that wait is kept alive with after()
    // so the visitor response never waits on P5. "sent" leaves the shared
    // family inbox to the P5 email; anything else, or no bridge at all, sends
    // this email to every recipient exactly as before.
    const teamEmail: Promise<InquiryDeliveryResult | null> = deliverInquiryChannel(intake, {
      inquiryKey: intakeResult.inquiryKey, revisionKey: claimedRevisionKey, channel: "adminEmail",
      deliver: async () => {
        const { client, fromEmail } = await getUncachableEmailClient();
        const from = formatFromAddress(fromEmail);
        const enrichment = (data.propertyProfile as PropertyEnrichment | null) ?? null;
        const adminHtml = buildAdminEmailHtml(lead, enrichment);
        await sendSiteTeamEmail({
          bridge,
          label: "consultation",
          recipients: () => getAdminRecipientEmails(SITE_CONFIG.email),
          send: async (adminEmail) => {
            const adminResult = await client.emails.send({
              from,
              // No reply-to-the-lead shortcut when they didn't leave an email -
              // the admin email body still shows their preferred contact method.
              replyTo: data.email ? formatLeadReplyTo(data.name, data.email) : undefined,
              to: adminEmail,
              subject: buildAdminSubject(lead),
              html: adminHtml,
              text: htmlToPlainText(adminHtml),
            }, { idempotencyKey: resendIdempotencyKey(intakeResult.inquiryKey, revisionKey, "admin", adminEmail) });
            if (adminResult?.error) {
              throw new Error(`Admin email failed: ${adminResult.error.message}`);
            }
          },
        });
      },
    }).catch((teamEmailErr) => {
      console.error("[consultation] Team email channel failed:", teamEmailErr);
      return null;
    });
    try {
      after(() => teamEmail);
    } catch (teamEmailErr) {
      console.error("[consultation] Could not schedule the team email:", teamEmailErr);
    }

    // The visitor waits for these only: the lead dashboard forward and the
    // customer's confirmation. Neither depends on the bridge.
    const delivery: InquiryDeliveryResult[] = await Promise.all([
      deliverInquiryChannel(intake, {
        inquiryKey: intakeResult.inquiryKey, revisionKey: claimedRevisionKey, channel: "crm",
        deliver: async () => {
          const result = await forwardToLeadDashboard({
      fullName: data.name, email: data.email, phone: data.phone,
      // Field names must match the dashboard's externalLeadSchema exactly; it
      // strips anything it does not recognise rather than erroring.
      propertyAddress: data.address || undefined,
      city: (data.propertyProfile as { city?: string; state?: string; zip?: string } | null)?.city || undefined,
      state: (data.propertyProfile as { city?: string; state?: string; zip?: string } | null)?.state || undefined,
      zip: data.zip || (data.propertyProfile as { city?: string; state?: string; zip?: string } | null)?.zip || undefined,
      projectTypes: data.projectType ? [data.projectType] : [],
      finalNotes: data.message || undefined,
      // Zoning, lot size, assessed value, owner and occupancy as structured
      // fields, alongside the same rows the admin email renders.
      property: buildLeadPropertyRecord(crmProfile),
      // The whole request as text, in the notes field the dashboard keeps.
      // No price: this site computes none.
      estimateSummary: appendAttributionEvidence(buildLeadNotes(crmLead, crmProfile), data.attribution),
      source: "boiseconstruction.co",
          }, {
            idempotencyKey: `crm:${intakeResult.inquiryKey}:${revisionKey}`,
          });
          if (!result.delivered) throw new Error(result.error || "CRM delivery failed");
        },
      }),
      ...(data.email ? [deliverInquiryChannel(intake, {
        inquiryKey: intakeResult.inquiryKey, revisionKey: claimedRevisionKey, channel: "customerEmail",
        deliver: async () => {
          const { client, fromEmail } = await getUncachableEmailClient();
          const customerHtml = buildCustomerEmailHtml(lead);
          const customerResult = await client.emails.send({
            from: formatFromAddress(fromEmail),
            replyTo: getReplyToAddress(),
            to: data.email,
            subject: buildCustomerSubject(lead),
            html: customerHtml,
            text: buildCustomerEmailText(lead),
          }, { idempotencyKey: resendIdempotencyKey(intakeResult.inquiryKey, revisionKey, "customer", data.email) });
          if (customerResult?.error) {
            throw new Error(`Customer email failed: ${customerResult.error.message}`);
          }
        },
      })] : []),
    ]);

    return NextResponse.json({
      success: true,
      accepted: true,
      inquiryKey: intakeResult.inquiryKey,
      conversionId: intakeResult.conversionId,
      newInquiry: intakeResult.inserted,
      conversionEligible: intakeResult.conversionEligible,
      // Lets this visitor add details and files to the same request
      // (/api/consultation/details, /api/consultation/files) for two hours.
      detailsToken: detailsTokenFor(intakeResult.inquiryKey),
      // The team email is decided after this response (see teamEmail above), so
      // it is reported as deferred, not as delivered or failed.
      delivery: [
        ...delivery.map(({ channel, attempted, delivered }) => ({ channel, attempted, delivered })),
        { channel: "adminEmail" as const, attempted: false, delivered: false, deferred: true },
      ],
    });
  } catch (err) {
    if (err instanceof LeadRequestError) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    console.error("[consultation] Error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
