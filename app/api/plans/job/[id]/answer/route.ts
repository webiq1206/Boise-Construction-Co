import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Re-priced a plan job's millwork takeoff after an answer. Retired on 29 November 2026: no price is computed on this site. */
export async function POST() {
  return retiredCalculatorResponse();
}
