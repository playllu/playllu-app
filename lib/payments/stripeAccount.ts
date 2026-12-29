/**
 * WHOSE STRIPE ACCOUNT A PAYMENT GOES TO: the city's (29 Dec 2026).
 *
 * Prague is paid into Hraj Fotbal's Czech account, Bangkok into Playco's Thai
 * one. Each city has its own three values, named after it:
 *
 *   Prague    STRIPE_SECRET_KEY           NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY           STRIPE_WEBHOOK_SECRET
 *   Bangkok   STRIPE_SECRET_KEY_BANGKOK   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_BANGKOK   STRIPE_WEBHOOK_SECRET_BANGKOK
 *
 * NEVER A FALLBACK. A city without its own keys cannot take cards, and says so.
 * Borrowing another city's account would put baht into the Czech company's books
 * with nothing on the page to show it.
 */
export interface StripeAccount {
  secretKey: string;
  publishableKey: string;
}

/** The unsuffixed names are Prague's: they are what the live site already has. */
const HOME_CITY = "prague";

function envName(base: string, city: string): string {
  return city === HOME_CITY ? base : `${base}_${city.toUpperCase().replace(/-/g, "_")}`;
}

function read(base: string, city: string): string | null {
  return process.env[envName(base, city)]?.trim() || null;
}

/** Both halves, because one without the other is a broken checkout. */
export function stripeAccount(city: string): StripeAccount | null {
  const secretKey = read("STRIPE_SECRET_KEY", city);
  const publishableKey = read("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", city);
  if (!secretKey || !publishableKey) return null;

  // The easy mistake: the same key pasted twice. Then every baht would go to Prague.
  if (city !== HOME_CITY && secretKey === read("STRIPE_SECRET_KEY", HOME_CITY)) {
    console.error(`stripe: ${envName("STRIPE_SECRET_KEY", city)} is Prague's key; cards stay off in ${city}`);
    return null;
  }
  return { secretKey, publishableKey };
}

export function stripeWebhookSecret(city: string): string | null {
  return read("STRIPE_WEBHOOK_SECRET", city);
}
