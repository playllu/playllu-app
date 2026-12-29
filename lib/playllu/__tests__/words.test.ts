import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lib/i18n/locales";
import { playlluWords } from "@/lib/playllu/words";

/** Every `path: text` pair in a table. */
function texts(value: unknown, at = ""): [string, string][] {
  if (typeof value === "string") return [[at, value]];
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, item]) => texts(item, `${at}.${key}`));
}

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("Playllu's words", () => {
  const english = new Map(texts(playlluWords("en")));

  it.each(LOCALES.filter((locale) => locale !== "en"))("has every sentence in %s, with the same blanks to fill", (locale) => {
    // Act
    const translated = new Map(texts(playlluWords(locale)));

    // Assert
    for (const [at, text] of english) {
      expect(translated.get(at)?.trim(), at).toBeTruthy();
      expect(holes(translated.get(at)!), at).toEqual(holes(text));
    }
  });
});
