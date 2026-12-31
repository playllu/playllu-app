/**
 * Accounts without an email, for the founders trying the private preview
 * (Jachym, 31 Dec 2026). Off unless a deployment says `TEST_ACCOUNTS=on`, and
 * never on in production whatever it says: such an account skips the proof
 * that somebody owns an address.
 */
export function testAccountsOn(): boolean {
  return process.env.TEST_ACCOUNTS === "on" && process.env.VERCEL_ENV !== "production";
}
