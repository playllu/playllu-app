"use client";

import { useState } from "react";
import { giveKudosAction } from "@/app/reviews/actions";
import { useLocale } from "@/components/LocaleProvider";
import { fillTemplate } from "@/lib/i18n/template";
import { kudosKinds, MAX_KUDOS_PER_PLAYER } from "@/lib/progress/progress";
import { progressWords } from "@/lib/progress/words";

export interface KudosPlayer {
  nickname: string;
  photoUrl: string | null;
  initials: string;
  given: string[];
}

/**
 * "Who stood out?", on the page of a game that is over, for those who played in
 * it. Every tap is saved by itself: there is no form to lose, and a second tap
 * takes a compliment back.
 */
export function KudosPanel({ gameId, sport, players }: { gameId: string; sport: string | undefined; players: readonly KudosPlayer[] }) {
  const words = progressWords(useLocale());
  const [given, setGiven] = useState<Readonly<Record<string, readonly string[]>>>(
    Object.fromEntries(players.map((player) => [player.nickname, player.given])),
  );
  const [open, setOpen] = useState<string | null>(null);
  const [problem, setProblem] = useState<"failed" | "closed" | null>(null);

  async function toggle(nickname: string, kind: string) {
    const before = given[nickname];
    const after = before.includes(kind) ? before.filter((one) => one !== kind) : [...before, kind];
    if (after.length > MAX_KUDOS_PER_PLAYER) return;
    setProblem(null);
    setGiven((all) => ({ ...all, [nickname]: after }));
    const outcome = await giveKudosAction(gameId, nickname, after);
    if (outcome === "saved") return;
    setGiven((all) => ({ ...all, [nickname]: before }));
    setProblem(outcome === "gone" ? "closed" : "failed");
  }

  return (
    <section id="kudos" data-testid="kudos-panel" className="scroll-mt-24 rounded-[22px] border border-volt bg-surface p-5 md:p-7">
      <h2 className="m-0 font-display text-[30px] leading-none text-bone md:text-[34px]">{words.give.title}</h2>
      <p className="mb-0 mt-2 text-body leading-relaxed text-sand">{fillTemplate(words.give.body, { max: String(MAX_KUDOS_PER_PLAYER) })}</p>
      <ul className="m-0 mt-5 grid list-none items-start gap-2 p-0 md:grid-cols-2">
        {players.map(({ nickname, photoUrl, initials }) => {
          const chosen = given[nickname];
          const isOpen = open === nickname;
          return (
            <li key={nickname} data-testid="kudos-player" className={`rounded-[16px] border ${isOpen || chosen.length > 0 ? "border-volt" : "border-hairline"} bg-surface-raised/40`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : nickname)}
                className="flex min-h-[60px] w-full cursor-pointer items-center gap-3 bg-transparent px-3 py-2 text-left"
              >
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-pill bg-bark text-body font-extrabold text-bone">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a public avatar at 44px, as in the lineup's own list */}
                  {photoUrl ? <img src={photoUrl} alt="" className="h-full w-full object-cover" /> : initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-bold text-bone">{nickname}</span>
                  {chosen.length > 0 && (
                    <span className="block text-small text-terracotta-light">{chosen.map((kind) => words.kudos[kind as keyof typeof words.kudos]).join(", ")}</span>
                  )}
                </span>
                <span aria-hidden className={`text-[22px] leading-none text-terracotta-light transition-transform ${isOpen ? "rotate-45" : ""}`}>
                  +
                </span>
              </button>
              {isOpen && (
                <div className="flex flex-wrap gap-2 px-3 pb-3.5">
                  {kudosKinds(sport).map((kind) => {
                    const on = chosen.includes(kind);
                    return (
                      <button
                        key={kind}
                        type="button"
                        aria-pressed={on}
                        disabled={!on && chosen.length >= MAX_KUDOS_PER_PLAYER}
                        onClick={() => void toggle(nickname, kind)}
                        className={`min-h-11 cursor-pointer rounded-pill border px-4 text-[14px] font-bold disabled:cursor-default disabled:opacity-40 ${
                          on ? "border-terracotta bg-terracotta text-oat" : "border-hairline-strong bg-transparent text-bone hover:border-volt"
                        }`}
                      >
                        {words.kudos[kind]}
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p role="alert" className="m-0 text-small text-danger empty:hidden [&:not(:empty)]:mt-3">
        {problem ? words.give[problem] : ""}
      </p>
    </section>
  );
}
