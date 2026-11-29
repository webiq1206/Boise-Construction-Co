import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Read a plan job that ended in a locally priced millwork takeoff. Retired on 29 November 2026: no price is computed on this site. */
export async function GET() {
  return retiredCalculatorResponse();
}
