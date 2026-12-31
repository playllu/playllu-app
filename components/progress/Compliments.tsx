import type { Progress } from "@/lib/progress/progress";
import type { ProgressWords } from "@/lib/progress/words";

/** What people said after games, counted. Never who said it. */
export function Compliments({ kudos, own, words }: { kudos: Progress["kudos"]; own: boolean; words: ProgressWords }) {
  return (
    <section data-testid="compliments" className="mt-10">
      <h2 className="m-0 font-display text-[26px] leading-none text-bone md:text-[30px]">{words.kudosTitle}</h2>
      {kudos.length === 0 ? (
        <p className="mb-0 mt-3 text-body text-sand">{own ? words.kudosEmpty : words.kudosEmptyOther}</p>
      ) : (
        <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
          {kudos.map(({ kind, count }) => (
            <li key={kind} className="flex min-h-11 items-center gap-2.5 rounded-pill border border-hairline-strong bg-surface py-1.5 pl-4 pr-2 text-body font-bold text-bone">
              {words.kudos[kind]}
              <span className="flex h-7 min-w-7 items-center justify-center rounded-pill bg-terracotta px-2 text-small font-extrabold text-oat">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
