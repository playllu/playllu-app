import { creditPrice } from "@/lib/cities/money";
import { formatDate } from "@/lib/format";
import { getLocale, getStrings } from "@/lib/i18n/server";
import { fillTemplate } from "@/lib/i18n/template";
import { creditsLabel } from "@/lib/pass/credits";
import { gamesEquivalent, type CreditBatch } from "@/lib/pass/queries";
import { progressWords } from "@/lib/progress/words";

/** Every city's credits in one card: how many, where they work and until when. */
export async function CreditsCard({
  wallets,
  batches,
}: {
  wallets: readonly { city: string; name: string; balanceCzk: number }[];
  batches: readonly CreditBatch[];
}) {
  const [t, locale] = await Promise.all([getStrings(), getLocale()]);
  const words = progressWords(locale);
  return (
    <section data-testid="credits-card" className="mt-4 rounded-[22px] border border-hairline-strong bg-surface p-5 md:p-7">
      <h2 className="m-0 text-body font-extrabold text-bone">{words.credits}</h2>
      <ul className="m-0 mt-1 list-none p-0">
        {wallets.map((wallet) => {
          const credits = Math.floor(Math.max(0, wallet.balanceCzk) / creditPrice(wallet.city));
          const dates = expiries(batches, wallet.city);
          return (
            <li
              key={wallet.city}
              data-testid="credits-row"
              data-city={wallet.city}
              className="flex items-center justify-between gap-4 border-b border-hairline py-3.5 last:border-b-0 last:pb-0"
            >
              <span className="min-w-0">
                <span data-testid="credit-balance" className="font-display text-[28px] leading-none text-terracotta-light">
                  {credits > 0 ? creditsLabel(credits, locale, t) : words.noCredits}
                </span>
                <span className="mt-1 block text-body text-sand sm:ml-2 sm:mt-0 sm:inline">{fillTemplate(words.creditsIn, { city: wallet.name })}</span>
              </span>
              <span className="shrink-0 text-right text-small text-sand">
                {dates.map(([date, amount]) => (
                  <span key={date} className="block">
                    {fillTemplate(dates.length === 1 ? words.creditsUntil : words.creditsPartUntil, {
                      credits: creditsLabel(amount, locale, t),
                      date: formatDate(date, undefined, wallet.city),
                    })}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Credits that run out on the same day are one line. */
function expiries(batches: readonly CreditBatch[], city: string): [string, number][] {
  const byDay = new Map<string, { at: string; amount: number }>();
  for (const batch of batches.filter((candidate) => candidate.city === city && candidate.remainingCzk > 0)) {
    const day = formatDate(batch.expiresAt, undefined, city);
    const known = byDay.get(day);
    byDay.set(day, { at: known?.at ?? batch.expiresAt, amount: (known?.amount ?? 0) + batch.remainingCzk });
  }
  return [...byDay.values()].map(({ at, amount }) => [at, gamesEquivalent(amount, city)]);
}
