/**
 * Central site configuration - NAP, URLs, and contact strings.
 * Override via env for staging; replace placeholder values before launch.
 */

import { SERVICE_AREA_LINE } from "./contentData";

const DEFAULT_PHONE = "(208) 477-1169";
const DEFAULT_PHONE_TEL = "2084771169";
const DEFAULT_EMAIL = "hello@boiseconstruction.co";
// This site now lives on its own domain. boiseremodeling.co was duplicated and
// rebuilt as Boise Construction Co, which runs at boiseconstruction.co;
// boiseremodeling.co remains the separate remodeling business. Every canonical,
// sitemap entry, OG URL, schema @id, and absolute link is built from this value.
const DEFAULT_SITE_URL = "https://boiseconstruction.co";

/**
 * E.164 form of a US number ("2084771169" -> "+12084771169"). tel: and sms:
 * links use it so they dial correctly from any handset, and the schema uses
 * the hyphenated variant the other family sites publish ("+1-208-477-1169").
 */
function toE164Digits(tel: string): string {
  const digits = tel.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return tel;
}

function toE164Hyphenated(tel: string): string {
  const digits = tel.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length === 10) {
    return `+1-${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
  }
  return tel;
}

const PHONE_TEL = process.env.NEXT_PUBLIC_PHONE_TEL ?? DEFAULT_PHONE_TEL;

// Use the parent company for mail. No visitor or map directions.
const MAILING_ACTIVE = false;
export const MAILING_LINE = MAILING_ACTIVE ? "800 W Main Street, Suite 1460" : "";

export const SITE_CONFIG = {
  name: "Boise Construction Co",
  /**
   * The registered legal entity. This brand is an Idaho assumed business name
   * (DBA) of P5 Home Co LLC - there is no separate "Boise Construction Co LLC" company.
   * `name` above stays the DBA, which is what customers know and what belongs
   * in a GBP business-name field; `legalName` is the entity that actually
   * signs contracts, holds the registration and gets verified against state
   * records, so the two are deliberately different values.
   */
  legalName: "P5 Home Co LLC",
  /** The parent company as customers know it. legalName stays the registered entity. */
  parentName: "P5 Home Co",
  phone: process.env.NEXT_PUBLIC_PHONE ?? DEFAULT_PHONE,
  phoneTel: PHONE_TEL,
  /** Schema.org telephone, E.164 with hyphens, matching the sibling sites. */
  phoneE164: toE164Hyphenated(PHONE_TEL),
  phoneHref: `tel:${toE164Digits(PHONE_TEL)}`,
  phoneSmsHref: `sms:${toE164Digits(PHONE_TEL)}`,
  email: process.env.NEXT_PUBLIC_EMAIL ?? DEFAULT_EMAIL,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL,
  // Service-area locality only. Correspondence is kept separate from map data.
  address: {
    city: "Boise",
    state: "ID",
    postalCode: "83702",
    cityState: "Boise, ID",
    serviceArea: SERVICE_AREA_LINE,
  },
} as const;

export function formatPhoneDisplay(tel: string = SITE_CONFIG.phoneTel): string {
  const digits = tel.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return SITE_CONFIG.phone;
}
