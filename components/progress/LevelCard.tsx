import Link from "next/link";
import { Arrow } from "@/components/playllu/Arrow";
import { Bar } from "@/components/progress/Bar";
import { ClaimFreeGame } from "@/components/progress/ClaimFreeGame";
import { LevelBadge } from "@/components/progress/LevelBadge";
import { fillTemplate } from "@/lib/i18n/template";
import type { Locale } from "@/lib/i18n/locales";
import { pluralise } from "@/lib/i18n/plural";
import { passHref } from "@/lib/pass/href";
import { percentBetween, towardsFreeGame, type OwnProgress } from "@/lib/progress/progress";
import type { ProgressWords } from "@/lib/progress/words";

/** A player's own level, what comes next, and the rewards that are ready to take. */
export function LevelCard({
  progress,
  city,
  cityName,
  locale,
  words,
}: {
  progress: OwnProgress;
  /** Where a free game's credit goes, and whose passes the discount links to. */
  city: string;
  cityName: string;
  locale: Locale;
  words: ProgressWords;
}) {
  const { rules, levels } = progress;
  const number = new Intl.NumberFormat(locale);
  const xp = (value: number) => fillTemplate(words.xp, { n: number.format(value) });
  const collected = towardsFreeGame(progress);
  const left = rules.free_game_every - collected;
  const ready = progress.freeGamesReady;
  const how: [string, string][] = [
    [words.how.game, `+${rules.game}`],
    [words.how.week, `+${rules.week_in_a_row}`],
    [fillTemplate(words.how.guest, { max: String(rules.guests_max) }), `+${rules.guest}`],
    [words.how.praise, `+${rules.kudos_given}`],
    [fillTemplate(words.how.kudos, { max: String(rules.kudos_received_max) }), `+${rules.kudos_received}`],
    [words.how.accomplishments, `+${progress.accomplishments[0].xp[0]}–${progress.accomplishments[0].xp[2]}`],
  ];

  return (
    <section data-testid="level-card" className="mt-6 rounded-[22px] border border-hairline-strong bg-surface p-5 md:p-7">
      <LevelBadge progress={progress} locale={locale} words={words} />

      <div className={`mt-5 grid gap-3 ${progress.passDiscountReady ? "md:grid-cols-2" : ""}`}>
        <ClaimFreeGame
          ready={ready > 0}
          title={pluralise(words.freeGameReady, ready, locale)}
          hint={fillTemplate(words.claimHint, { city: cityName })}
          words={words}
          done={fillTemplate(words.claimed, { city: cityName })}
        >
          <p className="m-0 mb-3 flex items-baseline justify-between gap-3">
            <span className="text-body font-extrabold text-bone">{words.freeGame}</span>
            <span className="text-small text-sand">{fillTemplate(words.freeGameIn, { xp: number.format(left) })}</span>
          </p>
          <Bar tone="gold" percent={percentBetween(collected, 0, rules.free_game_every)} label={`${words.freeGame}: ${xp(collected)} / ${xp(rules.free_game_every)}`} />
        </ClaimFreeGame>
        {progress.passDiscountReady && (
          <Link
            href={passHref(city)}
            data-testid="pass-discount"
            className="flex items-center justify-between gap-4 rounded-[18px] border border-warn/60 bg-warn/10 p-4 text-bone no-underline hover:border-warn"
          >
            <span>
              <span className="block text-body font-extrabold">
                {fillTemplate(words.passDiscount, { percent: String(rules.pass_discount_percent) })}
              </span>
              <span className="mt-1 block text-small text-sand">{words.passDiscountHint}</span>
            </span>
            <Arrow />
          </Link>
        )}
      </div>

      <details className="group mt-4 border-t border-hairline pt-1">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-body font-bold text-bone [&::-webkit-details-marker]:hidden">
          {words.howTitle}
          <Arrow className="h-4 w-4 rotate-90 text-terracotta-light transition-transform group-open:-rotate-90" />
        </summary>
        <div className="grid gap-6 pb-2 pt-2 md:grid-cols-2">
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14px] text-sand">
            {how.map(([text, value]) => (
              <li key={text} className="flex justify-between gap-4">
                {text}
                <span className="shrink-0 font-extrabold text-terracotta-light">{value}</span>
              </li>
            ))}
            <li className="mt-1 flex justify-between gap-4 border-t border-hairline pt-3 font-extrabold text-bone">
              {words.freeGame}
              <span className="shrink-0">{xp(rules.free_game_every)}</span>
            </li>
          </ul>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14px]" aria-label={words.levelsTitle}>
            {levels.map(({ level, needs, reward }) => (
              <li key={level} className={`flex justify-between gap-4 ${level === progress.level ? "text-bone" : "text-sand"}`}>
                <span>
                  <span className="font-extrabold">
                    {level}. {words.levels[level - 1]}
                  </span>
                  {reward && <span className="block text-small text-sand">{words.rewards[reward]}</span>}
                </span>
                <span className="shrink-0">{xp(needs)}</span>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </section>
  );
}
