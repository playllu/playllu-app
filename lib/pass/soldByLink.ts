import { embeddedCheckoutEnabled } from "@/lib/payments/embeddedCheckout";
import { stripePassUrl } from "@/lib/payments/stripeLinks";

/** Whether a pass is sold through a fixed Stripe Payment Link, whose price no discount can change. */
export function soldByLink(city: string, games: number): boolean {
  return city === "prague" && !embeddedCheckoutEnabled(city) && stripePassUrl(games) !== null;
}
