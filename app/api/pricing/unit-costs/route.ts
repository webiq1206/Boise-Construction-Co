import { retiredCalculatorResponse } from "@/lib/retiredCalculator";

/** Served unit cost overrides to this site's own planning calculator. Retired: no price is computed on this site. */
export async function GET() {
  return retiredCalculatorResponse();
}
