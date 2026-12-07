import {
  LEADS_DASHBOARD_URL,
  buildPropertyRows,
  type PropertyEnrichment,
} from "@/server/services/consultationEmail";
import { P5_TEAM_NOTES_MAX_LINES, sanitizeTeamNotes } from "@/server/services/p5IntakeBridge";
import type { AttributionTouch, LeadAttribution } from "@/lib/leadAttribution";

/**
 * What this site adds to the one team email P5 sends ("From the website"):
 * the lead dashboard link, the county parcel record, and how the visitor found
 * the site.
 *
 * No price travels from here. This site's own planning range was retired on
 * 29 November 2026 (owner: nothing may use the old estimators), so there is no
 * range line, no team_internal_notes and no `estimate` for QuickBooks. A
 * visitor's price comes from the instant estimator on p5homeco.com, which
 * creates its own lead, team email and QuickBooks estimate.
 *
 * A "New lead" email is copied into HubSpot with its full body by the P5 inbox
 * sync, so no line may carry a cost, margin, markup, profit, contingency or
 * overhead number. P5 withholds such lines too.
 *
 * Never repeat what the bridge already sends (name, phone, email, address,
 * project type, message, timing, files). Every line is "Label: value".
 */

/**
 * Words that mark an internal figure. A line that mentions one is left out,
 * as a backstop: nothing below builds such a line on purpose, but a selection
 * label, an owner name or a landing page address is outside this file's
 * control.
 */
export const INTERNAL_FIGURE_WORDS =
  /\b(?:costs?|costing|margins?|mark-?ups?|profits?|contingenc(?:y|ies)|overheads?)\b/i;

export function mentionsInternalFigure(line: string): boolean {
  return INTERNAL_FIGURE_WORDS.test(line);
}

const EVIDENCE_LABELS: Record<AttributionTouch["evidence"], string> = {
  google_click_id: "Google Ads click",
  meta_click_id: "Meta click",
  campaign_parameters: "campaign link",
  referral: "referral",
  direct: "direct visit",
};

/** Campaign fields a person can read. Click ids are left out: they are long and mean nothing in an email. */
const CAMPAIGN_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "keyword"] as const;

/**
 * One fact per line, so a search keyword or a landing page address that
 * happens to contain one of the words above costs only its own line.
 */
function touchLines(prefix: string, touch: AttributionTouch): string[] {
  const lines = [`${prefix}: ${EVIDENCE_LABELS[touch.evidence] ?? "visit"}`];
  for (const key of CAMPAIGN_FIELDS) {
    if (touch.campaign?.[key]) lines.push(`${prefix}, ${key}: ${touch.campaign[key]}`);
  }
  if (touch.referrer) lines.push(`${prefix}, referrer: ${touch.referrer}`);
  if (touch.landing) lines.push(`${prefix}, landing page: ${touch.landing}`);
  return lines;
}

/** Each section fails alone, so one unreadable value cannot cost the team the other lines. */
function section(build: () => string[]): string[] {
  try {
    return build();
  } catch (error) {
    console.error("[p5-intake] Team note section skipped:", error instanceof Error ? error.message : error);
    return [];
  }
}

function dashboardLines(): string[] {
  return [`Lead dashboard: ${LEADS_DASHBOARD_URL}`];
}

function propertyLines(profile: PropertyEnrichment | null | undefined): string[] {
  if (!profile) return [];
  return buildPropertyRows(profile).map(([label, value]) => `${label}: ${value}`);
}

function attributionLines(attribution: LeadAttribution | null | undefined): string[] {
  if (!attribution?.latest) return [];
  const latest = touchLines("How they found us (browser reported)", attribution.latest);
  if (!attribution.first || attribution.first.at === attribution.latest.at) return latest;
  const first = touchLines(`First visit ${attribution.first.at.slice(0, 10)} (browser reported)`, attribution.first);
  return [...latest, ...first];
}

/**
 * Leaves out any line that mentions an internal figure, keeps the first lines
 * and says how many were left out for length, so a long list never silently
 * loses its tail. The lead dashboard has the complete record.
 */
export function fitTeamNotes(lines: string[]): string[] {
  const all = lines.map((line) => line.trim()).filter((line) => line && !mentionsInternalFigure(line));
  if (all.length <= P5_TEAM_NOTES_MAX_LINES) return sanitizeTeamNotes(all);
  const kept = P5_TEAM_NOTES_MAX_LINES - 1;
  return sanitizeTeamNotes([
    ...all.slice(0, kept),
    `Not shown: ${all.length - kept} more lines, the full record is on the lead dashboard`,
  ]);
}

/** Step 1: a request or a callback. */
export function buildConsultationTeamNotes(input: {
  profile?: PropertyEnrichment | null;
  attribution?: LeadAttribution | null;
}): string[] {
  return fitTeamNotes([
    ...dashboardLines(),
    ...section(() => propertyLines(input.profile)),
    ...section(() => attributionLines(input.attribution)),
  ]);
}

/**
 * Step 2 ("Help us prepare"): the details themselves ride in the bridge fields
 * (the notes block, timing, best time, files). What they do not carry is the
 * parcel record looked up for the address given in this step.
 */
export function buildDetailsTeamNotes(input: { profile?: PropertyEnrichment | null }): string[] {
  return fitTeamNotes([...dashboardLines(), ...section(() => propertyLines(input.profile))]);
}
