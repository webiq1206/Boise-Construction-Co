import type { LeadPropertyRecord } from "@/server/services/leadRecord";

/**
 * Awaited forwarding to the Boise Construction lead dashboard. Provider
 * failures are returned to the caller so durable intake can persist them.
 *
 * FIELD NAMES ARE A CONTRACT. The dashboard validates with a plain zod object,
 * which strips unknown keys, so a field named even slightly differently is
 * silently discarded rather than rejected. These names match
 * `externalLeadSchema` in the BRC-Lead-Dashboard repo exactly. Verified against
 * that source: fullName and email are required, everything else optional.
 */

/* Limits taken from the dashboard's externalLeadSchema. Exceeding any of them
   fails validation and loses the whole lead, so every string is clamped before
   it is sent rather than trusted to be short enough. */
const FINAL_NOTES_LIMIT = 1990;      // schema max 2000
const PROJECT_SCOPE_LIMIT = 1990;    // schema max 2000
const ESTIMATE_SUMMARY_LIMIT = 19_900; // schema max 20000

function clamp(value: string, limit: number): string {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 20)}\n...[truncated]`;
}

interface ForwardPayload {
  /* Required by the dashboard */
  fullName: string;
  email: string;

  /* Contact + property, named exactly as the dashboard expects */
  phone?: string;
  propertyAddress?: string;
  city?: string;
  state?: string;
  zip?: string;

  /* Project fields */
  projectTypes?: string[];
  budgetRange?: string;
  projectScope?: string;
  projectGoals?: string;
  /** The homeowner's own message. Short by nature; the estimate record does not
   *  belong here, it belongs in estimateSummary. */
  finalNotes?: string;

  source?: string;

  /**
   * County parcel record: zoning, lot size, assessed value, owner and
   * occupancy. Passthrough on the dashboard side, so fields added here are
   * not silently stripped.
   */
  property?: LeadPropertyRecord;

  /**
   * The whole request as readable text. The field keeps the dashboard's name
   * (20k limit, not 2k like finalNotes); it carries no price, because this
   * site computes none (owner, 29 November 2026).
   */
  estimateSummary?: string;
}

export interface LeadDashboardForwardResult {
  delivered: boolean;
  duplicate?: boolean;
  error?: string;
}

export async function forwardToLeadDashboard(
  payload: ForwardPayload,
  options?: { idempotencyKey?: string },
): Promise<LeadDashboardForwardResult> {
  const key = process.env.LEAD_DASHBOARD_KEY;
  if (!key) {
    console.warn(
      "[lead-dashboard] LEAD_DASHBOARD_KEY is not set; lead was NOT forwarded to the CRM."
    );
    return { delivered: false, error: "LEAD_DASHBOARD_KEY is not configured" };
  }

  const body: ForwardPayload = {
    ...payload,
    finalNotes: payload.finalNotes ? clamp(payload.finalNotes, FINAL_NOTES_LIMIT) : undefined,
    projectScope: payload.projectScope ? clamp(payload.projectScope, PROJECT_SCOPE_LIMIT) : undefined,
    estimateSummary: payload.estimateSummary
      ? clamp(payload.estimateSummary, ESTIMATE_SUMMARY_LIMIT)
      : undefined,
  };

  try {
    const res = await fetch("https://leads.boiseconstruction.co/api/external/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        ...(options?.idempotencyKey
          ? { "Idempotency-Key": options.idempotencyKey }
          : {}),
      },
      body: JSON.stringify(body),
    });
    // 409 is the dashboard's duplicate guard: the durable inquiry is already
    // represented there, so this is a successful idempotent outcome.
    if (res.status === 409) {
      console.info("[lead-dashboard] Duplicate request; CRM kept the existing lead.");
      return { delivered: true, duplicate: true };
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      const error =
        `Forward rejected: ${res.status} ${res.statusText} ${detail.slice(0, 300)}`.trim();
      console.error(`[lead-dashboard] ${error}`);
      return { delivered: false, error };
    }
    return { delivered: true };
  } catch (err) {
    const error = err instanceof Error ? err.message : "CRM request failed";
    console.error("[lead-dashboard] Forward failed:", error);
    return { delivered: false, error };
  }
}
