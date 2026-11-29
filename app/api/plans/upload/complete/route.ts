import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Closed an upload for the retired local plan estimator. Retired on 29 November 2026: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
