import type { Locale } from "@/lib/i18n/locales";
import type { StringsOverlay } from "@/lib/i18n/resolve";

/**
 * The app's own sentences where Playllu says something else: words that fit a
 * volleyball court as well as a pitch, and its sign-up questions. Hraj Fotbal
 * keeps its own.
 */
export const PLAYLLU_OVERRIDES: Record<Locale, StringsOverlay | null> = {
  en: {
    auth: { countryLabel: "Where are you from?", countryPlaceholder: "Choose a country", skillLabel: "What is your level?" },
    booking: { partyLimited: "Only {n} more can fit in this game." },
    profile: {
      statHoursOne: "hour played",
      statHoursFew: "hours played",
      statHoursMany: "hours played",
      badges: { explorerHint: "Play at 3 different venues", ironLegsHint: "Play for 10 hours" },
    },
  },
  cs: {
    // "Hřiště" is a pitch and a court.
    auth: { countryLabel: "Odkud jsi?", countryPlaceholder: "Vyber zemi", skillLabel: "Jaká je tvoje úroveň?" },
  },
  ru: {
    auth: { countryLabel: "Откуда ты?", countryPlaceholder: "Выбери страну", skillLabel: "Какой у тебя уровень?" },
    booking: { partyLimited: "В эту игру поместится ещё только {n}." },
    profile: {
      statHoursOne: "час в игре",
      statHoursFew: "часа в игре",
      statHoursMany: "часов в игре",
      badges: { ironLegsHint: "Проведи в игре 10 часов" },
    },
  },
  uk: {
    auth: { countryLabel: "Звідки ти?", countryPlaceholder: "Обери країну", skillLabel: "Який у тебе рівень?" },
    booking: { partyLimited: "У цю гру поміститься ще тільки {n}." },
    profile: {
      statHoursOne: "година у грі",
      statHoursFew: "години у грі",
      statHoursMany: "годин у грі",
      badges: { ironLegsHint: "Проведи у грі 10 годин" },
    },
  },
};
