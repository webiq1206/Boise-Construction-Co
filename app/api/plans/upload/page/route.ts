import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Stored a page for the retired local plan estimator. Retired: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
