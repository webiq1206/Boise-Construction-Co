import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Read one chunk of a plan set for the retired local plan estimator. Retired on 29 November 2026: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
