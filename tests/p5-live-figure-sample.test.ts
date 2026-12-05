/**
 * Sample of the QA crawl (Hank). Each case is inputs only. The dollar band,
 * when the active release can be priced, comes from priceEstimate and the
 * customer view. A design add-on is the complete-plans range subtracted from
 * the no-plans range. This file stores no release id, digest, or dollar amount.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { resetSitePricingMemory, sitePricing } from "../lib/p5/pricingReleaseClient.ts";
import { runWithPricing } from "../lib/p5/pricingReleaseScope.ts";

const ADDRESS = "100 Example Ave, Boise, ID 83702";
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const band = (low: number, high: number) => `${money(low)} to ${money(high)}`;

type Answers = Record<string, string | number>;
type Sample = {
  name: string;
  files: string[];
  project: string;
  lowTier: "builder" | "mid" | "high" | "luxury";
  highTier: "builder" | "mid" | "high" | "luxury";
  answers: Answers;
  sqft?: number;
  plansDelta?: boolean;
};

const SAMPLES: Sample[] = [
  {
    name: "2,400 sq ft home, Essential to Signature, attached 2-car garage, no basement, no plans",
    files: ["shared/homepageFaqs.ts", "shared/seoContent.ts"],
    project: "custom-home",
    lowTier: "builder",
    highTier: "mid",
    answers: { sqft: 2400, garage: "two", basement: "none" },
    sqft: 2400,
  },
  {
    name: "design and engineering add-on for that 2,400 sq ft home",
    files: ["shared/seoContent.ts", "shared/content/pillars/boise-home-building-cost-guide.ts"],
    project: "custom-home",
    lowTier: "builder",
    highTier: "mid",
    answers: { sqft: 2400, garage: "two", basement: "none" },
    plansDelta: true,
  },
  {
    name: "detached ADU, Essential",
    files: ["shared/content/wave2/adu-cost-boise.ts"],
    project: "adu",
    lowTier: "builder",
    highTier: "builder",
    answers: { type: "detached" },
  },
  {
    name: "1,200 sq ft detached garage or shop, Essential",
    files: ["shared/seoContent.ts"],
    project: "garage-shop",
    lowTier: "builder",
    highTier: "builder",
    answers: { sqft: 1200 },
    sqft: 1200,
  },
];

type Range = { low: number; high: number };

async function priceCustomer(project: string, tier: Sample["lowTier"], answers: Answers): Promise<Range | null> {
  const root = process.env.P5_HOME_CO_DIR;
  if (!root || !existsSync(path.join(root, "app/lib/estimator/price.ts"))) return null;
  const release = await sitePricing();
  if (release.source !== "fetched" && release.source !== "published") return null;
  const price = await import(pathToFileURL(path.join(root, "app/lib/estimator/price.ts")).href);
  return runWithPricing(release, () => {
    const estimate = price.priceEstimate(
      { brand: "construction", project, tier, answers, address: ADDRESS, property: null },
      { now: new Date() },
    );
    const view = price.customerEstimate(estimate, { token: "t".repeat(40), address: null, createdAt: new Date(), officialCopy: "after-review" });
    const low = view.range?.low;
    const high = view.range?.high;
    if (typeof low !== "number" || typeof high !== "number") return null;
    return { low, high };
  });
}

test("a sample of QA scenarios follows the active release or carries no stored figure", async () => {
  resetSitePricingMemory();
  const live = await sitePricing();
  assert.equal(typeof live.version, "string");
  assert.equal(live.digest.length, 64);

  for (const sample of SAMPLES) {
    const text = sample.files.map((file) => readFileSync(file, "utf8")).join("\n");
    assert.match(text, /instant estimate/, sample.name);
    if (sample.plansDelta) {
      assert.match(text, /complete plans/, sample.name);
      assert.equal(/\$\d/.test(text), false, `${sample.name} stores a dollar add-on`);
    }
    const none = await priceCustomer(sample.project, sample.lowTier, sample.answers);
    const high = sample.lowTier === sample.highTier ? none : await priceCustomer(sample.project, sample.highTier, sample.answers);
    if (!none || !high) {
      assert.equal(/\$\d/.test(text), false, `${sample.name} still stores a figure the active release did not price`);
      continue;
    }
    let shown: Range = { low: none.low, high: high.high };
    if (sample.plansDelta) {
      const completeLow = await priceCustomer(sample.project, sample.lowTier, { ...sample.answers, plans: "complete" });
      const completeHigh = await priceCustomer(sample.project, sample.highTier, { ...sample.answers, plans: "complete" });
      assert.ok(completeLow && completeHigh, sample.name);
      shown = { low: none.low - completeLow.low, high: high.high - completeHigh.high };
    }
    const phrase = band(shown.low, shown.high);
    const perFoot = sample.sqft ? band(Math.ceil(shown.low / sample.sqft), Math.ceil(shown.high / sample.sqft)) : null;
    const hasPhrase = text.includes(phrase) || (perFoot !== null && text.includes(perFoot));
    if (!hasPhrase) assert.equal(/\$\d/.test(text), false, `${sample.name} shows a figure other than the active release`);
  }
  resetSitePricingMemory();
});
