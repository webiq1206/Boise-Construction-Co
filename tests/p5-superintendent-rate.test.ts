import test from "node:test";
import assert from "node:assert/strict";
import { FIXED_CHARGES, fixedBookCharge } from "../lib/p5/netPricingPolicy.ts";
import { setDefaultPricing, type ActivePricing } from "../lib/p5/pricingContext.ts";
import { PRICE_BOOK } from "../lib/p5/priceBookData.ts";
import { PROJECT_SERVICE_RATE, PROJECT_SERVICE_ROLES } from "../lib/p5/projectServices.ts";

test("new quotes sell superintendent 01-31-02 at $120 and a stored release keeps its own rate", () => {
  assert.equal(FIXED_CHARGES["01-31-02"]?.price, 120);
  assert.equal(FIXED_CHARGES["01-31-02"]?.hours, 1);
  assert.equal(fixedBookCharge("01-31-02")?.price, 120);
  assert.equal(fixedBookCharge("PB-01-31-02")?.price, 120);
  assert.equal(PROJECT_SERVICE_RATE, 125);
  for (const code of ["01-31-03", "01-31-04", "01-31-05"] as const) {
    assert.equal(PROJECT_SERVICE_ROLES.some(role => role.code === code), true);
    assert.equal(FIXED_CHARGES[code], undefined);
  }
  const book = PRICE_BOOK.find(row => row[0] === "01-31-02");
  assert.ok(book);
  assert.deepEqual(book.slice(10, 14), [74.18, 74.18, 74.18, 74.18]);

  const release = {
    version: "P5-BID-2026-11-25",
    digest: "stored-release",
    source: "published",
    snapshot: { rules: { fixedCharges: { "01-31-02": 125 } } },
  } as unknown as ActivePricing;
  setDefaultPricing(release);
  try {
    assert.equal(fixedBookCharge("01-31-02")?.price, 125);
  } finally {
    setDefaultPricing(undefined);
  }
  assert.equal(fixedBookCharge("01-31-02")?.price, 120);
});
