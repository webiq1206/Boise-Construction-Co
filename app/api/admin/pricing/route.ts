import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** The admin unit cost editor for this site's own planning engine. Retired on 29 November 2026: no price is computed on this site. */
export async function GET() {
  return retiredCalculatorResponse();
}
export async function PATCH() {
  return retiredCalculatorResponse();
}
