/**
 * The answer every retired local calculator gives (owner, 29 November 2026:
 * nothing may use this site's old estimators). No price, no saved estimate and
 * no lead comes from one of these routes. A price range comes from the instant
 * estimate; a request to a person goes through /estimate.
 */
export const RETIRED_CALCULATOR_MESSAGE = "This calculator has moved to the instant estimate.";

export function retiredCalculatorResponse(): Response {
  return Response.json(
    { priceable: false, message: RETIRED_CALCULATOR_MESSAGE, nextStep: "/instant-estimate", requestPath: "/estimate" },
    { status: 410, headers: { "cache-control": "no-store" } },
  );
}
