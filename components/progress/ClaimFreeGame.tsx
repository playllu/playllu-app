"use client";

import { useActionState } from "react";
import { claimFreeGameAction, type ClaimState } from "@/app/account/rewards";
import type { ProgressWords } from "@/lib/progress/words";

const idle: ClaimState = { status: "idle" };

/**
 * A free game that is earned waits until it is taken, so its 60 days start when
 * the player wants them to. `children` is the way to the next one, shown once
 * none is left, with the confirmation above it.
 */
export function ClaimFreeGame({
  ready,
  title,
  hint,
  done,
  words,
  children,
}: {
  ready: boolean;
  title: string;
  hint: string;
  done: string;
  words: ProgressWords;
  children: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(claimFreeGameAction, idle);
  return (
    <div data-testid="free-game" className={`rounded-[18px] p-4 ${ready ? "border border-terracotta bg-terracotta/15" : "bg-surface-raised"}`}>
      <p role="status" className="m-0 text-body font-bold text-bone empty:hidden [&:not(:empty)]:mb-4">
        {state.status === "claimed" ? done : state.status === "error" ? words.claimFailed : ""}
      </p>
      {ready ? (
        <form action={action}>
          <p className="m-0 text-body-lg font-extrabold text-bone">{title}</p>
          <p className="mb-0 mt-1 text-small text-sand">{hint}</p>
          <button
            type="submit"
            disabled={pending}
            data-testid="claim-free-game"
            className="mt-3 min-h-12 w-full cursor-pointer rounded-pill bg-terracotta px-6 text-body font-extrabold text-oat disabled:opacity-60 md:w-auto"
          >
            {pending ? words.claiming : words.claim}
          </button>
        </form>
      ) : (
        children
      )}
    </div>
  );
}
