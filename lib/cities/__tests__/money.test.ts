import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_CITIES } from "@/lib/cities/catalog";
import { CITY_MONEY, cityMoney, creditPrice, inCurrencyOf } from "@/lib/cities/money";
import { cityPhoto } from "@/lib/cities/photos";
import { instantAt, wallClock } from "@/lib/cities/wallClock";
import { formatGameDateTime, formatMoney, formatTimeSpan } from "@/lib/format";
import { playlluStrings } from "@/lib/playllu/strings";
import { LOCALES } from "@/lib/i18n/locales";

const MIGRATIONS = path.resolve(__dirname, "../../../supabase/migrations");
const sql = readdirSync(MIGRATIONS).filter((name) => name >= "20261222").map((name) => readFileSync(path.join(MIGRATIONS, name), "utf8")).join("\n");

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SITE_BRAND", "playllu"));
afterEach(() => vi.unstubAllEnvs());

describe("a city's money", () => {
  it("is what the database says it is", () => {
    const rows = [...sql.matchAll(/\('([a-z-]+)',\s+'[^']+',\s+'[A-Z]{2}', '([A-Z]{3})', '([A-Za-z_/]+)'/g)];
    expect(rows.map(([, slug]) => slug).sort()).toEqual(Object.keys(CITY_MONEY).sort());
    for (const [, slug, currency, timeZone] of rows) expect(CITY_MONEY[slug]).toMatchObject({ currency, timeZone });

    const prices = Object.fromEntries(
      [...sql.matchAll(/set credit_price = (\d+) where slug = '([a-z-]+)'/g)].map(([, price, slug]) => [slug, Number(price)]),
    );
    for (const [slug, money] of Object.entries(CITY_MONEY)) expect(money.creditPrice).toBe(prices[slug] ?? null);
  });

  it("is written beside the amount", () => {
    expect(formatMoney(180, "prague")).toBe("180 CZK");
    expect(formatMoney(1400, "bangkok")).toBe("1,400 THB");
    expect(inCurrencyOf("bangkok", "Price (CZK)")).toBe("Price (THB)");
  });

  it("is never guessed for a city nobody set up", () => {
    expect(() => cityMoney("atlantis")).toThrow(/atlantis/);
    expect(() => creditPrice("zurich")).toThrow(/zurich/);
  });

  it("is crowns everywhere on Hraj Fotbal", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_BRAND", "");
    expect(cityMoney("Praha").currency).toBe("CZK");
  });
});

describe("a city's clock", () => {
  const kickOff = "2027-01-05T11:00:00Z";
  it("shows a game at the time it starts there", () => {
    expect(formatGameDateTime(kickOff, "en", "bangkok")).toBe("Tuesday 5 January 18:00");
    expect(formatGameDateTime(kickOff, "en", "prague")).toBe("Tuesday 5 January 12:00");
    expect(formatTimeSpan(kickOff, "2027-01-05T13:00:00Z", "en", "bangkok")).toBe("18:00–20:00");
  });

  it("reads a typed time back to the same instant, on both sides of a clock change", () => {
    for (const zone of ["Europe/Prague", "Asia/Bangkok"]) {
      for (const at of ["2027-01-05T18:30", "2027-03-28T08:00", "2027-07-01T20:00", "2027-10-31T19:00"]) {
        expect(wallClock(instantAt(at, zone), zone)).toBe(at);
      }
    }
    expect(instantAt("2027-01-05T18:00", "Asia/Bangkok").toISOString()).toBe("2027-01-05T11:00:00.000Z");
    expect(Number.isNaN(instantAt("", "Asia/Bangkok").getTime())).toBe(true);
  });
});

describe("the cities on the landing page", () => {
  it("each have money, a credited photo and a name in every language", () => {
    expect(FALLBACK_CITIES.map((city) => city.slug)).toEqual(["prague", "zurich", "bangkok", "ho-chi-minh-city"]);
    for (const city of FALLBACK_CITIES) {
      expect(CITY_MONEY[city.slug]).toMatchObject({ currency: city.currency, timeZone: city.timeZone });
      expect(cityPhoto(city.slug)?.credit).toBeTruthy();
      for (const locale of LOCALES) expect(playlluStrings(locale, 12).cityNames[city.slug]).toBeTruthy();
    }
  });
});
