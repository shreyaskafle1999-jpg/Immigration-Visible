import Stripe from "stripe";

let cached: Stripe | null = null;

export function getStripe(): Stripe {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  cached = new Stripe(key);
  return cached;
}

export type StripePlan = "starter" | "agency";

export function priceIdForPlan(plan: StripePlan): string {
  const id =
    plan === "starter"
      ? process.env.STRIPE_STARTER_PRICE_ID?.trim()
      : process.env.STRIPE_AGENCY_PRICE_ID?.trim();
  if (!id) {
    throw new Error(`Stripe price ID for plan "${plan}" is not configured.`);
  }
  return id;
}

export function planForPriceId(priceId: string): StripePlan | null {
  if (priceId === process.env.STRIPE_STARTER_PRICE_ID?.trim()) return "starter";
  if (priceId === process.env.STRIPE_AGENCY_PRICE_ID?.trim()) return "agency";
  return null;
}
