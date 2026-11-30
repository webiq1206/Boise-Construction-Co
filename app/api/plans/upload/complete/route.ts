import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Closed an upload for the retired local plan estimator. Retired: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
