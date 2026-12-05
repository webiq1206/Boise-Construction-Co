/**
 * Owner standing lock, Jared t2199u, 4 December 2026: a published page does not
 * carry a frozen dollar figure from the compiled cost book. The live release
 * is what the instant estimate shows. Third-party permit fees stay.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const figures = JSON.parse(readFileSync("shared/content/p5PublishedFigures.json", "utf8")) as {
  cases: Record<string, { tiers: Record<string, { low: number; high: number }> }>;
};
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const frozen = new Set<string>();
for (const item of Object.values(figures.cases)) {
  for (const tier of Object.values(item.tiers)) frozen.add(`${money(tier.low)} to ${money(tier.high)}`);
}

const COPY = [
  "shared/seoContent.ts",
  "shared/homepageFaqs.ts",
  "shared/gbpProfile.ts",
  "shared/resourcePdfContent.ts",
  "shared/content/pillars/boise-home-building-cost-guide.ts",
  "public/llms.txt",
  "public/llms-full.txt",
];

test("published copy does not repeat a frozen estimator dollar range", () => {
  const problems: string[] = [];
  for (const file of COPY) {
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    for (const phrase of frozen) if (text.includes(phrase)) problems.push(`${file}: ${phrase}`);
  }
  assert.deepEqual(problems, []);
});

test("schema does not publish a price range marker", () => {
  const schema = readFileSync("lib/schema.ts", "utf8");
  assert.equal(schema.includes("priceRange"), false);
});
