import {
  escapeHtml,
  wrapEmailHtml,
  EMAIL_BRAND,
} from "@/server/services/emailLayout";
import { SITE_CONFIG } from "@/shared/siteConfig";
import {
  BRAND_ACCENT,
  paperScheduleCard,
  requestConfirmation,
  scheduleIntentFor,
} from "@/server/services/scheduleEmail";

/*
 * The emails a request form produces. A request carries no price: this site's
 * own planning range was retired on 29 November 2026 (owner: nothing may use
 * the old estimators), so nothing here reads a pricing engine. Prices come from
 * the instant estimator on p5homeco.com and the shared document estimator.
 */

/** The lead's submitted contact details + note. */
export interface LeadContact {
  name: string;
  phone: string;
  email: string;
  address: string;
  zip?: string;
  projectType: string;
  budget?: string;
  message?: string;
  /** How the visitor asked to be reached: "phone" (call), "text" or "email". */
  preferredContact?: "email" | "phone" | "text";
  /** "callback" when the visitor used "Have us call you" on the quote form. */
  requestKind?: "quote" | "callback";
}

const PREFERRED_CONTACT_LABELS = { phone: "Call", text: "Text", email: "Email" } as const;

/** Optional county property enrichment shown to the internal team only. */
export interface PropertyEnrichment {
  county?: "ada" | "canyon";
  parcelId?: string;
  lotSizeSqFt?: number;
  lotSizeAcres?: number;
  zoning?: string;
  zoningCategory?: string;
  subdivision?: string;
  ownerName?: string;
  ownerOccupied?: boolean;
  assessedValue?: number;
  permittingAuthority?: string;
  jurisdiction?: string;
}

/**
 * Lead dashboard the internal team works out of. Overridable per environment so
 * a staging deploy does not point staff at production leads.
 *
 * This links to the dashboard root rather than a specific lead: the inserts in
 * the lead routes do not capture the generated row id, and the dashboard's URL
 * shape for an individual lead is not known here, so a deep link would be a
 * guess that could land on a 404. Swap in a per-lead URL once both are settled.
 */
export const LEADS_DASHBOARD_URL =
  process.env.NEXT_PUBLIC_LEADS_DASHBOARD_URL ?? "https://leads.boiseremodeling.co";

export function formatUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** Only quotes/backslashes/newlines break a Reply-To header; strip them. */
export function formatLeadReplyTo(name: string, email: string): string {
  const clean = name.replace(/[\r\n"\\]/g, "").trim();
  return clean ? `"${clean}" <${email}>` : email;
}

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function telHrefOf(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const CELL = `padding:11px 0;border-bottom:1px solid ${EMAIL_BRAND.hairline};`;
const LABEL_CELL = `${CELL}color:${EMAIL_BRAND.textMuted};width:46%;`;
const VALUE_CELL = `${CELL}color:${EMAIL_BRAND.text};`;
const SECTION_TITLE = `font-size:13px;font-weight:400;color:${EMAIL_BRAND.textMuted};margin:0 0 12px;text-transform:uppercase;letter-spacing:0.12em;`;


function buildPropertyBlock(profile: PropertyEnrichment | null | undefined): string {
  if (!profile) return "";
  const rows = buildPropertyRows(profile);
  if (rows.length === 0) return "";
  return `<div style="background:${EMAIL_BRAND.raised};border-radius:4px;padding:18px;margin:24px 0;">
      <p style="margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:${EMAIL_BRAND.textMuted};">County parcel record</p>
      ${rows
        .map(
          ([label, value]) =>
            `<p style="margin:4px 0;color:${EMAIL_BRAND.text};">${escapeHtml(label)}: ${escapeHtml(value)}</p>`
        )
        .join("\n      ")}
    </div>`;
}

/**
 * Shared by the HTML email and the CRM note so the team reads the same figures
 * in both places. Every row here is published by the county. Home square
 * footage, bed and bath counts, and year built are absent on purpose: the
 * parcel layers do not carry them, and inventing them once put a city-average
 * guess in front of the sales team labelled as a record.
 */
export function buildPropertyRows(
  profile: PropertyEnrichment
): Array<[string, string]> {
  const rows: Array<[string, string]> = [];
  const usd = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

  if (profile.parcelId) rows.push(["Parcel", profile.parcelId]);
  if (profile.zoning) {
    rows.push([
      "Zoning",
      profile.zoningCategory ? `${profile.zoning} (${profile.zoningCategory})` : profile.zoning,
    ]);
  }

  if (profile.lotSizeAcres) {
    const acres = profile.lotSizeAcres.toFixed(2);
    rows.push([
      "Lot",
      profile.lotSizeSqFt
        ? `${acres} acres (${profile.lotSizeSqFt.toLocaleString("en-US")} sq ft)`
        : `${acres} acres`,
    ]);
  } else if (profile.lotSizeSqFt) {
    rows.push(["Lot", `${profile.lotSizeSqFt.toLocaleString("en-US")} sq ft`]);
  }

  if (profile.assessedValue) rows.push(["Assessed value", usd(profile.assessedValue)]);
  if (profile.ownerName) rows.push(["Owner of record", profile.ownerName]);
  if (profile.ownerOccupied !== undefined) {
    rows.push([
      "Occupancy",
      profile.ownerOccupied
        ? "Owner occupied (homeowner's exemption on file)"
        : "No homeowner's exemption, likely a rental or second home",
    ]);
  }
  if (profile.subdivision) rows.push(["Subdivision", profile.subdivision]);
  if (profile.permittingAuthority) rows.push(["Permits", profile.permittingAuthority]);

  return rows;
}

/**
 * Internal-team email: full contact details, the lead's note, the county
 * parcel record, and one-click reply and call. The send layer sets Reply-To to
 * the lead (see formatLeadReplyTo).
 */
export function buildAdminEmailHtml(
  lead: LeadContact,
  profile?: PropertyEnrichment | null,
): string {
  const firstName = firstNameOf(lead.name);
  const telHref = telHrefOf(lead.phone);
  const projectLabel = lead.projectType;
  const mailtoSubject = encodeURIComponent(`Re: your ${projectLabel} project | ${SITE_CONFIG.name}`);

  return wrapEmailHtml({
    title: lead.requestKind === "callback" ? "Callback Request" : "New Consultation Request",
    subtitle: `${lead.name}`,
    content: `
      <p style="margin:0 0 20px;font-size:15px;color:${EMAIL_BRAND.text};line-height:1.6;">
        New lead from the website. Everything you need to follow up is below, no CRM login required.
      </p>
      ${lead.requestKind === "callback" ? `<p style="margin:0 0 20px;font-size:15px;font-weight:600;color:${EMAIL_BRAND.text};line-height:1.6;">Callback request: ${escapeHtml(firstName)} asked us to call ${escapeHtml(lead.phone)}.</p>` : ""}

      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 26px;">
        <tr>
          <td style="padding-right:10px;">
            <a href="mailto:${escapeHtml(lead.email)}?subject=${mailtoSubject}" style="display:inline-block;background:${EMAIL_BRAND.text};color:${EMAIL_BRAND.bg};padding:12px 24px;text-decoration:none;border-radius:6px;font-size:14px;">Reply to ${escapeHtml(firstName)}</a>
          </td>
          <td>
            <a href="${escapeHtml(telHref)}" style="display:inline-block;background:transparent;color:${EMAIL_BRAND.text};border:1px solid ${EMAIL_BRAND.accent};padding:11px 24px;text-decoration:none;border-radius:6px;font-size:14px;">Call ${escapeHtml(lead.phone)}</a>
          </td>
        </tr>
        <tr>
          <td colspan="2" style="padding-top:10px;">
            <a href="${escapeHtml(LEADS_DASHBOARD_URL)}" style="display:inline-block;background:transparent;color:${EMAIL_BRAND.textMuted};border:1px solid ${EMAIL_BRAND.hairline};padding:11px 24px;text-decoration:none;border-radius:6px;font-size:14px;">View in lead dashboard</a>
          </td>
        </tr>
      </table>

      <div style="margin:0 0 8px;">
        <p style="${SECTION_TITLE}">Lead contact</p>
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="${LABEL_CELL}">Name</td><td style="${VALUE_CELL}">${escapeHtml(lead.name)}</td></tr>
          <tr><td style="${LABEL_CELL}">Phone</td><td style="${CELL}"><a href="${escapeHtml(telHref)}" style="color:${EMAIL_BRAND.accent};text-decoration:none;">${escapeHtml(lead.phone)}</a></td></tr>
          <tr><td style="${LABEL_CELL}">Email</td><td style="${CELL}"><a href="mailto:${escapeHtml(lead.email)}" style="color:${EMAIL_BRAND.accent};text-decoration:none;">${escapeHtml(lead.email)}</a></td></tr>
          ${lead.preferredContact ? `<tr><td style="${LABEL_CELL}">Preferred contact</td><td style="${VALUE_CELL}">${lead.requestKind === "callback" ? "Call back" : PREFERRED_CONTACT_LABELS[lead.preferredContact]}</td></tr>` : ""}
          <tr><td style="${LABEL_CELL}">Address</td><td style="${VALUE_CELL}">${lead.address ? `${escapeHtml(lead.address)}${lead.zip ? ` ${escapeHtml(lead.zip)}` : ""}` : "Not provided"}</td></tr>
          <tr><td style="${LABEL_CELL}">Project</td><td style="${VALUE_CELL}">${escapeHtml(projectLabel)}</td></tr>
          ${lead.budget ? `<tr><td style="${LABEL_CELL}">Desired budget</td><td style="${VALUE_CELL};font-weight:600;">${escapeHtml(lead.budget)}</td></tr>` : ""}
        </table>
      </div>

      ${buildPropertyBlock(profile)}

      <div style="background:${EMAIL_BRAND.raised};border-left:3px solid ${EMAIL_BRAND.accent};padding:20px;margin:24px 0;border-radius:4px;">
        <p style="margin:0 0 8px;font-weight:400;color:${EMAIL_BRAND.text};">Notes from the lead</p>
        <p style="margin:0;color:${EMAIL_BRAND.text};line-height:1.6;white-space:pre-wrap;">${escapeHtml(lead.message || "(none provided)")}</p>
      </div>

      <p style="font-size:12px;color:${EMAIL_BRAND.textMuted};margin-top:16px;">Reply to this email to respond directly to ${escapeHtml(firstName)}. Submitted via ${escapeHtml(SITE_CONFIG.siteUrl)}.</p>
    `,
  });
}

/** Lead-facing confirmation. Leads with Schedule now. A callback names the 15 minute phone consult; a project request names the 1 hour home walkthrough. */
export function buildCustomerEmailHtml(lead: LeadContact): string {
  const message = requestConfirmation({
    firstName: firstNameOf(lead.name),
    brandName: SITE_CONFIG.name,
    intent: scheduleIntentFor({ requestKind: lead.requestKind }),
    phone: SITE_CONFIG.phone,
    accent: BRAND_ACCENT,
  });
  return wrapEmailHtml({
    title: "We have your request",
    content: paperScheduleCard(message.html),
  });
}

/** Plain text twin. The booking URL is written out; the button alone is not enough. */
export function buildCustomerEmailText(lead: LeadContact): string {
  return requestConfirmation({
    firstName: firstNameOf(lead.name),
    brandName: SITE_CONFIG.name,
    intent: scheduleIntentFor({ requestKind: lead.requestKind }),
    phone: SITE_CONFIG.phone,
    accent: BRAND_ACCENT,
  }).text;
}

export function buildAdminSubject(lead: LeadContact): string {
  if (lead.requestKind === "callback") return `Callback request: ${lead.name} · ${lead.phone}`;
  return `New consultation request: ${lead.name}`;
}

export function buildCustomerSubject(lead: LeadContact): string {
  return requestConfirmation({
    firstName: firstNameOf(lead.name),
    brandName: SITE_CONFIG.name,
    intent: scheduleIntentFor({ requestKind: lead.requestKind }),
    phone: SITE_CONFIG.phone,
  }).subject;
}
