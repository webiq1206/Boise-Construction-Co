import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Compared this site's own planning range with closed jobs. Retired: no price is computed on this site. */
export async function GET() {
  return retiredCalculatorResponse();
}
export async function PATCH() {
  return retiredCalculatorResponse();
}
