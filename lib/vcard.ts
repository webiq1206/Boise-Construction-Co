import { BUSINESS_INFO } from "@/lib/seo";
import { CONTRACTOR_REGISTRATION_LABEL } from "@/shared/contractorRegistration";
import { MAILING_LINE, SITE_CONFIG } from "@/shared/siteConfig";

/** Escape special characters per vCard 3.0 (RFC 2426). */
function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function formatTelE164(tel: string): string {
  const digits = tel.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return tel;
}

function foldLine(line: string, max = 75): string {
  if (line.length <= max) return line;
  const parts: string[] = [line.slice(0, max)];
  let rest = line.slice(max);
  while (rest.length > 0) {
    parts.push(` ${rest.slice(0, max - 1)}`);
    rest = rest.slice(max - 1);
  }
  return parts.join("\r\n");
}

/** Build a vCard 3.0 payload from canonical site config (single source of truth). */
export function buildBusinessVCard(): string {
  const tel = formatTelE164(SITE_CONFIG.phoneTel);
  const hoursSummary = Object.entries(BUSINESS_INFO.hours)
    .map(([day, hours]) => `${day[0].toUpperCase()}${day.slice(1)} ${hours}`)
    .join("; ");

  // Social profiles are intentionally left off the vCard for now: the Facebook
  // and Instagram handles still carry the old `boiseremodeling` slug, and until
  // it is confirmed whether the profiles were renamed, a saved contact should
  // not ship a link that may point at the wrong or a defunct account.
  const note = [
    ...(MAILING_LINE ? ["Mailing only. Address correspondence to P5 Home Co"] : []),
    "Treasure Valley design-build home builder.",
    `${CONTRACTOR_REGISTRATION_LABEL}.`,
    `${SITE_CONFIG.name} is a DBA of ${SITE_CONFIG.parentName}.`,
    SITE_CONFIG.address.serviceArea,
    `Hours: ${hoursSummary}`,
  ].join("\n");

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    foldLine("N:Perkins;Nick;;;"),
    foldLine("FN:Nick Perkins"),
    foldLine(`ORG:${escapeVCard(SITE_CONFIG.name)}`),
    foldLine("TITLE:Founder"),
    foldLine(`TEL;TYPE=WORK,VOICE:${tel}`),
    foldLine(`EMAIL;TYPE=WORK:${escapeVCard(SITE_CONFIG.email)}`),
    foldLine(`URL:${escapeVCard(SITE_CONFIG.siteUrl)}`),
    foldLine(
      `ADR;TYPE=WORK${MAILING_LINE ? ",POSTAL" : ""}:;;${escapeVCard(MAILING_LINE)};${SITE_CONFIG.address.city};${SITE_CONFIG.address.state};${SITE_CONFIG.address.postalCode};USA`,
    ),
    foldLine(`NOTE:${escapeVCard(note)}`),
    "END:VCARD",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export const BUSINESS_VCARD_PATH = "/contact.vcf";
export const BUSINESS_VCARD_FILENAME = "Boise-Construction-Co.vcf";
