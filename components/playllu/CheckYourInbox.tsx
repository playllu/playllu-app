"use client";

import { useActionState, useEffect } from "react";
import { confirmWithCode, resendConfirmation, type InboxState } from "@/app/signup/actions";
import { useLocale, useStrings } from "@/components/LocaleProvider";
import { playlluWords } from "@/lib/playllu/words";

const INITIAL: InboxState = { status: "idle" };

/**
 * The wait between signing up and a confirmed address, with a way on from every
 * place it gets stuck: the link does not open here (the code), nothing arrived
 * (send it again), the address was wrong (start over).
 */
export function CheckYourInbox({ email, next }: { email: string; next: string }) {
  const t = useStrings();
  const words = playlluWords(useLocale()).signup.inbox;
  const [code, sendCode, checking] = useActionState(confirmWithCode, INITIAL);
  const [again, sendAgain, sending] = useActionState(resendConfirmation, INITIAL);

  // The button that led here was at the end of a long form.
  useEffect(() => window.scrollTo(0, 0), []);

  return (
    <div data-testid="check-inbox" className="mt-7 flex flex-col gap-5">
      <h2 className="m-0 font-display text-section-title text-bone">{t.auth.verifyTitle}</h2>
      <p className="m-0 text-body-lg text-oat">{t.auth.verifyBody.replace("{email}", email)}</p>

      <form action={sendCode} className="flex flex-col gap-3">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        <label htmlFor="signup-code" className="field-label">
          {t.auth.otpLead}
        </label>
        <div className="flex gap-2">
          <input
            id="signup-code"
            name="token"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={12}
            className="field min-w-0 flex-1 tabular-nums tracking-[0.2em]"
          />
          <button
            type="submit"
            disabled={checking}
            className="shrink-0 rounded-pill bg-volt px-5 text-body-lg font-extrabold text-surface disabled:opacity-50"
          >
            {checking ? t.common.loading : words.confirm}
          </button>
        </div>
        {code.message && (
          <p role="alert" className="m-0 text-sm text-red-400">
            {code.message}
          </p>
        )}
      </form>

      <form action={sendAgain} className="flex flex-col gap-2 border-t border-hairline pt-5">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        <p className="m-0 text-body text-muted">{words.nothing}</p>
        <button
          type="submit"
          disabled={sending}
          data-testid="resend-email"
          className="min-h-12 rounded-pill border border-hairline-strong px-5 text-body-lg font-bold text-bone hover:border-volt disabled:opacity-50"
        >
          {sending ? t.common.loading : words.again}
        </button>
        {again.message && (
          <p role="status" className={`m-0 text-sm ${again.status === "error" ? "text-red-400" : "text-volt"}`}>
            {again.message}
          </p>
        )}
      </form>

      {/* A plain load, so the form starts empty. */}
      <a href={`/signup?next=${encodeURIComponent(next)}`} className="text-body font-bold text-volt no-underline">
        {words.otherEmail}
      </a>
    </div>
  );
}
