import offerConfig from "@/config/offer.json";

export const bonusesIncludedByPlan = offerConfig.bonusesIncludedByPlan;

export const CHECKOUT_LINKS = offerConfig.checkoutLinks;

export const OFFER_PRICES = offerConfig.prices;

export function isExternalCheckoutUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) && !trimmed.includes("LINK_CHECKOUT");
}
