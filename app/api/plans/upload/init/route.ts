import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Opened an upload for the retired local plan estimator. Plans go to the shared estimator's own upload. Retired on 29 November 2026: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
