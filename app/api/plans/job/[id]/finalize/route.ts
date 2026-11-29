import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Merged a plan set and priced its millwork locally. Retired on 29 November 2026: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
