/**
 * Stripe counts in the currency's smallest unit: 180 CZK is 18000, but the dong
 * has nothing smaller than itself, so 50,000 VND is 50000. Our own amounts are
 * whole units everywhere.
 */
const WHOLE_UNIT_CURRENCIES: ReadonlySet<string> = new Set(["VND"]);

function perUnit(currency: string): number {
  return WHOLE_UNIT_CURRENCIES.has(currency.toUpperCase()) ? 1 : 100;
}

export function toMinorUnits(amount: number, currency: string): number {
  return Math.round(amount * perUnit(currency));
}

/**
 * Rounded DOWN: a fraction that rounded up would let a payment one haléř short
 * read as exact, and the underpayment check is what stands between an unpaid
 * party and a seated one.
 */
export function fromMinorUnits(amountTotal: number, currency: string): number {
  return Math.floor(amountTotal / perUnit(currency));
}
