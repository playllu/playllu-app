import { handleStripeWebhook } from "@/lib/payments/handleStripeWebhook";

export const dynamic = "force-dynamic";

/** Prague's Stripe account. The other cities have `./[city]`. */
export function POST(request: Request) {
  return handleStripeWebhook(request, "prague");
}
