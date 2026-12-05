/**
 * Parity harness for one fixed home (Jared t2199u, 4 December 2026).
 * The release id and digest are whatever is published now. This file does not
 * name one. A fixture is compared only when its digest is the active release;
 * a newer publish does not fail the run.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { resetSitePricingMemory, sitePricing } from "../lib/p5/pricingReleaseClient.ts";

const FIXTURE = "tests/fixtures/p5-pricing-parity.json";
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

type Fixture = {
  version?: string;
  digest?: string;
  cases?: { "home-2400"?: { mid?: { low: number; high: number } } };
};

test("parity follows the active release, not a pinned id or digest", async () => {
  resetSitePricingMemory();
  const live = await sitePricing();
  assert.equal(typeof live.version, "string");
  assert.ok(live.version.length > 0);
  if (live.source === "fetched" || live.source === "published" || live.source === "cached") {
    assert.equal(live.digest.length, 64);
    assert.notEqual(live.version, "unavailable");
  } else {
    assert.ok(live.source === "unavailable" || live.source === "baseline");
  }

  const home = readFileSync("shared/homepageFaqs.ts", "utf8");
  const figures = JSON.parse(readFileSync("shared/content/p5PublishedFigures.json", "utf8")) as {
    cases: { "home-2400": { tiers: { mid: { low: number; high: number } } } };
  };
  const compiled = figures.cases["home-2400"].tiers.mid;
  assert.equal(home.includes(`${money(compiled.low)} to ${money(compiled.high)}`), false);
  assert.match(home, /\/instant-estimate/);
  assert.match(home, /call for pricing/i);

  if (existsSync(FIXTURE)) {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Fixture;
    const sameRelease = typeof fixture.digest === "string" && fixture.digest === live.digest;
    if (sameRelease) {
      const mid = fixture.cases?.["home-2400"]?.mid;
      assert.equal(fixture.version, live.version);
      assert.ok(mid && mid.low > 0 && mid.high > mid.low);
      assert.equal(home.includes(`${money(mid.low)} to ${money(mid.high)}`), false);
    }
  }

  const route = readFileSync("app/api/p5-estimator/release/route.ts", "utf8");
  assert.match(route, /await sitePricing\(\)/);
  assert.match(route, /pricingRelease:sitePricingHealth\(\)/);
  assert.match(readFileSync("instrumentation-node.ts", "utf8"), /await import\("\.\/lib\/p5\/pricingReleaseClient"\)[\s\S]*warmSitePricing\(\)/);
  resetSitePricingMemory();
});
