import type { Locale } from "@/lib/i18n/locales";
import type { StringsOverlay } from "@/lib/i18n/resolve";

/**
 * Sentences that said "pitch", in words that also fit a volleyball court.
 * Playllu only: Hraj Fotbal is football and keeps its own. Czech needs none,
 * because "hřiště" is both.
 */
export const ANY_SPORT: Record<Locale, StringsOverlay | null> = {
  en: {
    booking: { partyLimited: "Only {n} more can fit in this game." },
    profile: {
      statHoursOne: "hour played",
      statHoursFew: "hours played",
      statHoursMany: "hours played",
      badges: { explorerHint: "Play at 3 different venues", ironLegsHint: "Play for 10 hours" },
    },
  },
  cs: null,
  ru: {
    booking: { partyLimited: "В эту игру поместится ещё только {n}." },
    profile: {
      statHoursOne: "час в игре",
      statHoursFew: "часа в игре",
      statHoursMany: "часов в игре",
      badges: { ironLegsHint: "Проведи в игре 10 часов" },
    },
  },
  uk: {
    booking: { partyLimited: "У цю гру поміститься ще тільки {n}." },
    profile: {
      statHoursOne: "година у грі",
      statHoursFew: "години у грі",
      statHoursMany: "годин у грі",
      badges: { ironLegsHint: "Проведи у грі 10 годин" },
    },
  },
};
