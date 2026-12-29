/**
 * What really happened to the confirmation email.
 *
 * SUPABASE HIDES ONE CASE ON PURPOSE. Signing up with an address that already
 * has an account answers 200 with a made-up user, sends nothing, and looks
 * exactly like success. The only sign is an empty `identities` list. Reading it
 * as success told people to check an inbox no email was going to reach
 * (29 Dec 2026).
 */
export type MailOutcome = "sent" | "taken" | "just_sent" | "failed";

interface SignUpAnswer {
  user: { identities?: unknown[] | null } | null;
  error: { code?: string; message: string } | null;
}

export function mailOutcome({ user, error }: SignUpAnswer): MailOutcome {
  if (error) {
    const text = error.message.toLowerCase();
    if (error.code === "user_already_exists" || text.includes("already registered") || text.includes("already exists")) return "taken";
    // "you can only request this after 42 seconds": the previous one is on its way.
    if (/after \d+ seconds?/.test(text)) return "just_sent";
    return "failed";
  }
  return user?.identities?.length === 0 ? "taken" : "sent";
}

/** Failures of the mailer, as opposed to something wrong with what was typed. */
export function isMailerFailure(error: { code?: string; message: string }): boolean {
  return (
    error.code === "over_email_send_rate_limit" ||
    error.code === "email_address_not_authorized" ||
    /sending confirmation|rate limit/i.test(error.message)
  );
}
