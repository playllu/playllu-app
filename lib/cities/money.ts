import { isPlayllu } from "../brand.ts";
import { PASS_REFERENCE_PRICE_CZK } from "../pass/creditPrice.ts";

/**
 * What money and time mean in each city.
 *
 * SQL IS THE AUTHORITY (`cities.currency`, `credit_price`, `time_zone`): every
 * charge is checked there again. This is the same answer without a database
 * read, for a price tag or a clock inside a component. A test compares the two,
 * so opening a city means a row in the table and a row here.
 */
export interface CityMoney {
  currency: string;
  timeZone: string;
  /** What one Credit (one seat) is worth. Null: the city cannot sell anything yet. */
  creditPrice: number | null;
}

export const CITY_MONEY: Readonly<Record<string, CityMoney>> = {
  prague: { currency: "CZK", timeZone: "Europe/Prague", creditPrice: PASS_REFERENCE_PRICE_CZK },
  zurich: { currency: "CHF", timeZone: "Europe/Zurich", creditPrice: null },
  bangkok: { currency: "THB", timeZone: "Asia/Bangkok", creditPrice: 300 },
  "ho-chi-minh-city": { currency: "VND", timeZone: "Asia/Ho_Chi_Minh", creditPrice: null },
};

/**
 * AN UNKNOWN CITY IS AN ERROR, never Prague: a page that fails gets noticed, a
 * Bangkok price written in crowns gets paid. On Hraj Fotbal it is Prague: its
 * database may still spell that city the old way.
 */
export function cityMoney(city: string): CityMoney {
  const money = CITY_MONEY[city] ?? (isPlayllu() ? undefined : CITY_MONEY.prague);
  if (!money) throw new Error(`No currency or time zone is set for the city "${city}"`);
  return money;
}

/** One Credit in this city, for turning a balance into seats. */
export function creditPrice(city: string): number {
  const price = cityMoney(city).creditPrice;
  if (price === null) throw new Error(`"${city}" has no Credit price yet`);
  return price;
}

/** "Price (CZK)" as this city's organisers should read it. The admin's labels are written for Prague. */
export function inCurrencyOf(city: string, label: string): string {
  return label.replace("CZK", cityMoney(city).currency);
}
