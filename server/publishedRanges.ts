/**
 * Published page ranges, priced when a page renders.
 *
 * The dollars are priceEstimate() then customerEstimate() for the case's
 * inputs, inside the active pricing release. They are not a net quote on one
 * cost-book line, and they are not the catalog compiled into the build.
 * When the release cannot be read, the sentence stays grammatical and has no number.
 */
import type { ActivePricing } from "../lib/p5/pricingContext";
import { sitePricing } from "../lib/p5/pricingReleaseClient";
import { runWithPricing } from "../lib/p5/pricingReleaseScope";
import { money } from "../shared/content/p5Figures";
import {
  PUBLISHED_FIGURE_CASES,
  type P5FigureKey,
  type P5Tier,
} from "../shared/content/publishedFigureCases";
import { customerEstimate, priceEstimate, priceWithheld } from "./published-pricer/estimator/price";
import { DEFAULT_SCOPE_SETTINGS } from "./published-pricer/scopes/types";

export type Range = { low: number; high: number };
type FigureBook = Record<string, Partial<Record<P5Tier, Range>>>;

const TIERS: P5Tier[] = ["builder", "mid", "high", "luxury"];
const ADDRESS = "100 Example Ave, Boise, ID 83702";
const CALL = "a preliminary range on the instant estimate (call for pricing)";
const TTL_MS = 60_000;

let cache: { digest: string; at: number; book: FigureBook } | null = null;

function laborRate(release: ActivePricing): number {
  const services = (release.snapshot as { rules?: { projectServices?: { rate?: number }[] } }).rules?.projectServices ?? [];
  const rate = services.find((role) => typeof role.rate === "number")?.rate;
  return typeof rate === "number" && rate > 0 ? rate : 125;
}

function liveRelease(release: ActivePricing): boolean {
  return release.source === "published" || release.source === "fetched" || release.source === "cached";
}

export async function loadActiveRelease(): Promise<ActivePricing | null> {
  const live = await sitePricing();
  return liveRelease(live) ? live : null;
}

function customerRange(release: ActivePricing, key: string, tier: P5Tier, now = new Date()): Range | null {
  const figure = PUBLISHED_FIGURE_CASES[key as P5FigureKey];
  if (!figure) return null;
  const settings = { ...DEFAULT_SCOPE_SETTINGS, laborRate: laborRate(release) };
  return runWithPricing(release, () => {
    const priced = priceEstimate(
      { brand: "construction", project: figure.project, tier, answers: { ...figure.answers }, address: ADDRESS, property: null },
      { now, settings },
    );
    if (priceWithheld(priced)) return null;
    const view = customerEstimate(priced, { token: "t".repeat(40), address: null, createdAt: now, officialCopy: "after-review" });
    const range = view.range;
    if (!range || typeof range.low !== "number" || typeof range.high !== "number") return null;
    return { low: range.low, high: range.high };
  });
}

function bookFor(release: ActivePricing, now = new Date()): FigureBook {
  const book: FigureBook = {};
  for (const key of Object.keys(PUBLISHED_FIGURE_CASES)) {
    const tiers: Partial<Record<P5Tier, Range>> = {};
    for (const tier of TIERS) {
      try {
        const range = customerRange(release, key, tier, now);
        if (range) tiers[tier] = range;
      } catch {
        // A tier the estimator cannot price is left out.
      }
    }
    book[key] = tiers;
  }
  return book;
}

async function publishedBook(): Promise<FigureBook | null> {
  const release = await loadActiveRelease();
  if (!release) return null;
  const now = Date.now();
  if (cache && cache.digest === release.digest && now - cache.at < TTL_MS) return cache.book;
  const book = bookFor(release);
  cache = { digest: release.digest, at: now, book };
  return book;
}

function rangeOf(book: FigureBook | null, key: string, tier: string): Range | null {
  return book?.[key]?.[tier as P5Tier] ?? null;
}

function spanText(book: FigureBook | null, key: string, from: string, to: string): string {
  const low = rangeOf(book, key, from || "builder");
  const high = rangeOf(book, key, to || "mid");
  if (!low || !high) return CALL;
  return `a preliminary range of ${money(low.low)} to ${money(high.high)}`;
}

function moneyText(book: FigureBook | null, key: string, from: string, to: string): string {
  const low = rangeOf(book, key, from || "builder");
  const high = rangeOf(book, key, to || "mid");
  if (!low || !high) return "the instant estimate (call for pricing)";
  return `${money(low.low)} to ${money(high.high)}`;
}

function perSqftText(book: FigureBook | null, key: string, from: string, to: string): string {
  const figure = PUBLISHED_FIGURE_CASES[key as P5FigureKey];
  const low = rangeOf(book, key, from || "builder");
  const high = rangeOf(book, key, to || "mid");
  if (!figure?.sqft || !low || !high) return "on the instant estimate (call for pricing)";
  return `${money(Math.ceil(low.low / figure.sqft))} to ${money(Math.ceil(high.high / figure.sqft))} per square foot`;
}

/** Design and engineering: plans none minus plans complete, at the stated tier ends. */
function plansText(book: FigureBook | null, from: string, to: string): string {
  const noneLow = rangeOf(book, "home-2400", from || "builder");
  const noneHigh = rangeOf(book, "home-2400", to || "mid");
  const doneLow = rangeOf(book, "home-2400-plans", from || "builder");
  const doneHigh = rangeOf(book, "home-2400-plans", to || "mid");
  if (!noneLow || !noneHigh || !doneLow || !doneHigh) return CALL;
  const low = Math.max(0, noneLow.low - doneLow.low);
  const high = Math.max(low, noneHigh.high - doneHigh.high);
  return `a preliminary range of ${money(low)} to ${money(high)}`;
}

function fillToken(kind: string, key: string, a: string | undefined, b: string | undefined, book: FigureBook | null): string {
  if (kind === "plans") return plansText(book, a || "builder", b || "mid");
  if (kind === "span") return spanText(book, key, a || "builder", b || "mid");
  if (kind === "money") return moneyText(book, key, a || "builder", b || a || "builder");
  if (kind === "persqft") return perSqftText(book, key, a || "builder", b || "mid");
  return CALL;
}

const TOKEN = /\{\{p5:([a-z0-9]+):([a-z0-9-]+)(?::([a-z0-9]+))?(?::([a-z0-9]+))?\}\}/g;

export function materializeFigures<T>(value: T, book: FigureBook | null): T {
  const walk = (input: unknown): unknown => {
    if (typeof input === "string") return input.replace(TOKEN, (_match, kind, key, a, b) => fillToken(kind, key, a, b, book));
    if (Array.isArray(input)) return input.map(walk);
    if (input && typeof input === "object") {
      const out: Record<string, unknown> = {};
      for (const [name, item] of Object.entries(input)) out[name] = walk(item);
      return out;
    }
    return input;
  };
  return walk(value) as T;
}

/** Fill every published-figure token from the active release. */
export async function liveCopy<T>(value: T): Promise<T> {
  return materializeFigures(value, await publishedBook());
}
