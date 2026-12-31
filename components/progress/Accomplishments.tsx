import { Icon, type IconName } from "@/components/Icon";
import { Bar } from "@/components/progress/Bar";
import type { Locale } from "@/lib/i18n/locales";
import { pluralise } from "@/lib/i18n/plural";
import { percentBetween, stepsDone, type Accomplishment, type AccomplishmentKey } from "@/lib/progress/progress";
import type { ProgressWords } from "@/lib/progress/words";

const ICONS: Readonly<Record<AccomplishmentKey, IconName>> = {
  games: "balls",
  streak: "calendar",
  kudos: "medal",
  met: "users",
  pitches: "pin",
  guests: "team",
};

/** Six accomplishments of three steps each. What comes next is always in sight, and so is what it is worth. */
export function Accomplishments({ items, locale, words }: { items: readonly Accomplishment[]; locale: Locale; words: ProgressWords }) {
  const steps = items.reduce((sum, item) => sum + stepsDone(item), 0);
  const total = items.reduce((sum, item) => sum + item.goals.length, 0);
  return (
    <section data-testid="accomplishments" className="mt-10">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-display text-[26px] leading-none text-bone md:text-[30px]">{words.accomplishments}</h2>
        <span className="text-small text-sand">
          {steps} / {total}
        </span>
      </div>
      <ul className="m-0 mt-4 grid list-none gap-3 p-0 md:grid-cols-2">
        {items.map((item) => (
          <Item key={item.key} item={item} locale={locale} words={words} />
        ))}
      </ul>
    </section>
  );
}

function Item({ item, locale, words }: { item: Accomplishment; locale: Locale; words: ProgressWords }) {
  const done = stepsDone(item);
  const complete = done === item.goals.length;
  const goal = item.goals[Math.min(done, item.goals.length - 1)];
  const text = pluralise(words.goals[item.key], goal, locale);
  return (
    <li data-testid="accomplishment" data-key={item.key} data-steps={done} className="flex gap-4 rounded-[18px] border border-hairline bg-surface p-4">
      <span
        aria-hidden
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border ${
          complete ? "border-warn text-warn" : done > 0 ? "border-terracotta text-terracotta-light" : "border-hairline-strong text-stone"
        }`}
      >
        <Icon name={ICONS[item.key]} className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 flex items-center justify-between gap-2">
          <span className="text-body font-extrabold text-bone">{words.names[item.key]}</span>
          <span aria-hidden className="flex gap-1">
            {item.goals.map((step, index) => (
              <span key={step} className={`h-2 w-2 rounded-pill ${index < done ? "bg-warn" : "bg-bark"}`} />
            ))}
          </span>
        </p>
        <p className="m-0 mt-0.5 flex justify-between gap-2 text-small text-sand">
          <span>{complete ? words.complete : text}</span>
          <span className="shrink-0">{complete ? item.value : `${item.value} / ${goal} · +${item.xp[done]} XP`}</span>
        </p>
        <div className="mt-2.5">
          <Bar percent={complete ? 100 : percentBetween(item.value, 0, goal)} label={text} tone={complete ? "gold" : "accent"} />
        </div>
      </div>
    </li>
  );
}
