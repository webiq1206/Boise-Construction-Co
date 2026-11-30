import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** The admin unit cost editor for this site's own planning engine. Retired: no price is computed on this site. */
export async function GET() {
  return retiredCalculatorResponse();
}
export async function PATCH() {
  return retiredCalculatorResponse();
}
