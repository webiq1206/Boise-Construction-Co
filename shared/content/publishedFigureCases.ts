/**
 * Stated inputs for a published construction figure.
 * The dollars are filled at request time. This file stores no price.
 */
export type P5Tier = "builder" | "mid" | "high" | "luxury";

export const P5_TIER_NAMES: Record<P5Tier, string> = {
  builder: "Essential",
  mid: "Signature",
  high: "Premium",
  luxury: "Luxury",
};

export type P5FigureKey =
  | "home-1600"
  | "home-2000"
  | "home-2400"
  | "home-3000"
  | "home-3600"
  | "home-1600-no-garage"
  | "home-2400-plans"
  | "adu-detached"
  | "adu-attached"
  | "garage-shop-864"
  | "garage-shop-1200";

export type PublishedFigureCase = {
  project: "custom-home" | "adu" | "garage-shop";
  label: string;
  answers: Record<string, string | number>;
  sqft?: number;
};

export const PUBLISHED_FIGURE_CASES: Record<P5FigureKey, PublishedFigureCase> = {
  "home-1600": { project: "custom-home", label: "1,600 sq ft home, attached 2-car garage", answers: { sqft: 1600 }, sqft: 1600 },
  "home-2000": { project: "custom-home", label: "2,000 sq ft home, attached 2-car garage", answers: { sqft: 2000 }, sqft: 2000 },
  "home-2400": { project: "custom-home", label: "2,400 sq ft home, attached 2-car garage", answers: { sqft: 2400 }, sqft: 2400 },
  "home-3000": { project: "custom-home", label: "3,000 sq ft home, attached 2-car garage", answers: { sqft: 3000 }, sqft: 3000 },
  "home-3600": { project: "custom-home", label: "3,600 sq ft home, attached 2-car garage", answers: { sqft: 3600 }, sqft: 3600 },
  "home-1600-no-garage": { project: "custom-home", label: "1,600 sq ft home, no garage", answers: { sqft: 1600, garage: "none" }, sqft: 1600 },
  "home-2400-plans": { project: "custom-home", label: "2,400 sq ft home with complete plans", answers: { sqft: 2400, plans: "complete" }, sqft: 2400 },
  "adu-detached": { project: "adu", label: "detached ADU of about 600 sq ft", answers: { type: "detached" }, sqft: 600 },
  "adu-attached": { project: "adu", label: "attached ADU", answers: { type: "attached" } },
  "garage-shop-864": { project: "garage-shop", label: "864 sq ft detached garage or shop", answers: { sqft: 864 }, sqft: 864 },
  "garage-shop-1200": { project: "garage-shop", label: "1,200 sq ft detached garage or shop", answers: { sqft: 1200 }, sqft: 1200 },
};

export function publishedFigureCase(key: string): PublishedFigureCase | undefined {
  return PUBLISHED_FIGURE_CASES[key as P5FigureKey];
}
