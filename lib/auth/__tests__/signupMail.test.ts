import { describe, expect, it } from "vitest";
import { isMailerFailure, mailOutcome } from "@/lib/auth/signupMail";

describe("what happened to the confirmation email", () => {
  it("sees through the made-up user Supabase returns for a known address", () => {
    expect(mailOutcome({ user: { identities: [] }, error: null })).toBe("taken");
    expect(mailOutcome({ user: null, error: { code: "user_already_exists", message: "User already registered" } })).toBe("taken");
  });

  it("says sent only for a new account", () => {
    expect(mailOutcome({ user: { identities: [{ provider: "email" }] }, error: null })).toBe("sent");
  });

  it("tells an email from a minute ago from one that never left", () => {
    const soon = { code: "over_email_send_rate_limit", message: "For security purposes, you can only request this after 42 seconds." };
    const limit = { code: "over_email_send_rate_limit", message: "email rate limit exceeded" };
    expect(mailOutcome({ user: null, error: soon })).toBe("just_sent");
    expect(mailOutcome({ user: null, error: limit })).toBe("failed");
    expect(isMailerFailure(limit)).toBe(true);
    expect(isMailerFailure({ code: "unexpected_failure", message: "Error sending confirmation email" })).toBe(true);
    expect(isMailerFailure({ code: "weak_password", message: "Password is too weak" })).toBe(false);
  });
});
