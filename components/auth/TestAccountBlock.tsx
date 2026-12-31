import { testAccountsOn } from "@/lib/preview/testAccounts";

/** On the private preview: a way in that waits for no email. English, for the founders. */
export function TestAccountBlock() {
  if (!testAccountsOn()) return null;
  return (
    <form
      action="/test-account"
      method="post"
      data-testid="test-account"
      className="mt-6 flex flex-col gap-3 rounded-card border border-hairline-volt p-5"
    >
      <p className="m-0 text-body text-oat">
        <b>Testing the preview?</b> Skip the email: get a new test account with free credits. No real money, no real bookings.
      </p>
      <button
        type="submit"
        className="min-h-12 cursor-pointer rounded-pill bg-volt px-5 text-body-lg font-extrabold text-surface"
      >
        Start with a test account
      </button>
    </form>
  );
}
