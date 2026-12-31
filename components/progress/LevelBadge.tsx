import { Bar } from "@/components/progress/Bar";
import { fillTemplate } from "@/lib/i18n/template";
import type { Locale } from "@/lib/i18n/locales";
import { percentBetween, ringFor, type Progress, type Ring } from "@/lib/progress/progress";
import type { ProgressWords } from "@/lib/progress/words";

const DISC: Readonly<Record<Ring | "none", string>> = {
  none: "border-bark text-bone",
  sand: "border-sand text-bone",
  terracotta: "border-terracotta text-bone",
  gold: "border-warn text-warn",
};

/** The level in its ring, its name, and the way to the next one. On a player's own page and on everybody's. */
export function LevelBadge({ progress, locale, words }: { progress: Progress; locale: Locale; words: ProgressWords }) {
  const number = new Intl.NumberFormat(locale);
  const { level, levelFrom, levelTo, nextReward } = progress;
  const next =
    levelTo === null
      ? words.topLevel
      : fillTemplate(words.toNextLevel, { xp: number.format(levelTo - progress.xp), level: words.levels[level] });
  return (
    <div className="flex items-center gap-4 md:gap-5">
      <span
        aria-hidden
        className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-pill border-4 bg-surface-raised font-display text-[34px] leading-none ${DISC[ringFor(level) ?? "none"]}`}
      >
        {level}
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-3">
          <span data-testid="level-name" className="font-display text-[28px] leading-none text-bone md:text-[34px]">
            <span className="sr-only">{fillTemplate(words.level, { n: String(level) })}: </span>
            {words.levels[level - 1]}
          </span>
          <span data-testid="xp" className="text-body font-extrabold text-terracotta-light">
            {fillTemplate(words.xp, { n: number.format(progress.xp) })}
          </span>
        </p>
        <div className="mt-3">
          <Bar percent={percentBetween(progress.xp, levelFrom, levelTo)} label={next} />
        </div>
        <p className="mb-0 mt-2 text-small text-sand">
          {next}
          {nextReward && ` · ${fillTemplate(words.nextReward, { reward: words.rewards[nextReward] })}`}
        </p>
      </div>
    </div>
  );
}
