/**
 * Parity harness for one fixed home (Jared t2199u, 4 December 2026).
 * When p5-home-co publishes tests/fixtures/p5-pricing-parity.json from the
 * live release, this brand's copy of that range must match it. Until that
 * fixture exists, the page does not print the compiled snapshot and tells
 * the reader to call for pricing.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const FIXTURE = "tests/fixtures/p5-pricing-parity.json";
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

test("a fixed 2,400 sq ft home matches the p5homeco release fixture", { skip: !existsSync(FIXTURE) }, () => {
  const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as {
    version: string;
    digest: string;
    cases: { "home-2400": { mid: { low: number; high: number } } };
  };
  assert.match(fixture.version, /^P5-BID-/);
  assert.match(fixture.digest, /^[a-f0-9]{64}$/);
  const published = JSON.parse(readFileSync("shared/content/p5PublishedFigures.json", "utf8")) as {
    rulesVersion: string;
    cases: { "home-2400": { tiers: { mid: { low: number; high: number } } } };
  };
  assert.equal(published.rulesVersion, fixture.version);
  assert.equal(published.cases["home-2400"].tiers.mid.low, fixture.cases["home-2400"].mid.low);
  assert.equal(published.cases["home-2400"].tiers.mid.high, fixture.cases["home-2400"].mid.high);
  const phrase = `${money(fixture.cases["home-2400"].mid.low)} to ${money(fixture.cases["home-2400"].mid.high)}`;
  assert.equal(readFileSync("shared/homepageFaqs.ts", "utf8").includes(phrase), false);
});

test("without a live parity fixture the homepage does not quote the compiled snapshot", () => {
  const home = readFileSync("shared/homepageFaqs.ts", "utf8");
  const figures = JSON.parse(readFileSync("shared/content/p5PublishedFigures.json", "utf8")) as {
    cases: { "home-2400": { tiers: { mid: { low: number; high: number } } } };
  };
  const mid = figures.cases["home-2400"].tiers.mid;
  assert.equal(home.includes(`${money(mid.low)} to ${money(mid.high)}`), false);
  assert.match(home, /\/instant-estimate/);
  assert.match(home, /call for pricing/i);
  const route = readFileSync("app/api/p5-estimator/release/route.ts", "utf8");
  assert.match(route, /await sitePricing\(\)/);
  assert.match(route, /pricingRelease:sitePricingHealth\(\)/);
  const startup = readFileSync("instrumentation.ts", "utf8");
  assert.match(startup, /warmSitePricing\(\)/);
});
