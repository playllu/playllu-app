import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityToOpen, findCity, isCityPath, RESERVED_SLUGS, suggestCity, type City } from "@/lib/cities/catalog";
import { cityForward } from "@/lib/cities/forward";
import { withQuery } from "@/lib/cities/links";

const city = (slug: string, countryCode: string, status: City["status"]): City => ({
  slug, countryCode, status, name: slug, currency: "CZK", timeZone: "Europe/Prague", sports: ["football"], comingSports: [],
});
const prague = city("prague", "CZ", "live");
const vienna = city("vienna", "AT", "live");
const zurich = city("zurich", "CH", "coming_soon");
const cities = [prague, vienna, zurich];

describe("cityToOpen", () => {
  it("opens the account's city, whatever this browser looked at last", () => {
    expect(cityToOpen(cities, { homeCity: "prague", rememberedCity: "vienna" })).toBe(prague);
  });

  it("opens the remembered city for someone with no account, or no city on it", () => {
    expect(cityToOpen(cities, { homeCity: null, rememberedCity: "vienna" })).toBe(vienna);
    expect(cityToOpen(cities, { homeCity: undefined, rememberedCity: "vienna" })).toBe(vienna);
  });

  it("shows a newcomer the landing page", () => {
    expect(cityToOpen(cities, { homeCity: null, rememberedCity: undefined })).toBeNull();
  });

  it("never opens a city that is not live, or a made-up cookie", () => {
    expect(cityToOpen(cities, { homeCity: "zurich", rememberedCity: null })).toBeNull();
    expect(cityToOpen(cities, { homeCity: null, rememberedCity: "../admin" })).toBeNull();
  });
});

describe("suggestCity", () => {
  it("puts the visitor's own country first and keeps the rest in order", () => {
    const result = suggestCity(cities, "at");
    expect(result.suggested).toBe(vienna);
    expect(result.cities).toEqual([vienna, prague, zurich]);
  });

  it("suggests nothing for a country without a live city, or an unknown one", () => {
    expect(suggestCity(cities, "CH")).toEqual({ suggested: null, cities });
    expect(suggestCity(cities, null)).toEqual({ suggested: null, cities });
  });
});

describe("city addresses", () => {
  it("lists every page folder as reserved, so no city can hide behind one", () => {
    const app = path.resolve(__dirname, "../../../app");
    const folders = readdirSync(app).filter((name) => !name.startsWith("[") && statSync(path.join(app, name)).isDirectory());
    expect(folders.filter((name) => !RESERVED_SLUGS.includes(name))).toEqual([]);
  });

  it("finds a city by its slug only", () => {
    expect(findCity(cities, "prague")).toBe(prague);
    expect(findCity(cities, "Prague")).toBeNull();
  });
});

describe("withQuery", () => {
  it("carries the ad tags and the chosen day through a redirect", () => {
    expect(withQuery("/prague", { utm_source: "meta", day: "2026-12-23", empty: undefined })).toBe(
      "/prague?utm_source=meta&day=2026-12-23",
    );
    expect(withQuery("/prague", {})).toBe("/prague");
  });
});

describe("isCityPath", () => {
  it("tells a city from a page of the app", () => {
    expect(isCityPath("/prague")).toBe(true);
    for (const page of ["/", "/account", "/games", "/game/20", "/prague/x"]) expect(isCityPath(page)).toBe(false);
  });
});

describe("cityForward", () => {
  const forward = (path: string, remembered?: string, search = "") =>
    cityForward(path, new URLSearchParams(search), { signedIn: true, rememberedCity: remembered }, ["prague", "vienna"]);

  it("opens the remembered city from the home page and the games list", () => {
    expect(forward("/", "prague")).toBe("/prague");
    expect(forward("/games", "vienna", "day=2026-12-23&utm_source=meta")).toBe("/vienna?day=2026-12-23&utm_source=meta");
  });

  it("opens the account's city over the one this browser looked at before", () => {
    const player = (homeCity: string | null) =>
      cityForward("/games", new URLSearchParams(), { signedIn: true, homeCity, rememberedCity: "vienna" }, ["prague", "vienna"]);
    expect(player("prague")).toBe("/prague");
    expect(player(null)).toBe("/vienna");
    expect(player("zurich")).toBe("/vienna");
  });

  it("leaves a visitor without an account on the home page, and opens their last city from Games", () => {
    const visitor = (path: string) => cityForward(path, new URLSearchParams(), { signedIn: false, rememberedCity: "vienna" }, ["prague", "vienna"]);
    expect(visitor("/")).toBeNull();
    expect(visitor("/games")).toBe("/vienna");
  });

  it("never touches a shared game link, or any other page", () => {
    expect(forward("/game/20", "prague")).toBeNull();
    expect(forward("/cities", "prague")).toBeNull();
  });

  it("does nothing for a newcomer, a paused city or a made-up cookie", () => {
    expect(forward("/", undefined)).toBeNull();
    expect(forward("/", "zurich")).toBeNull();
    expect(forward("/", "//evil.example")).toBeNull();
  });
});
