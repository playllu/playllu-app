import { describe, expect, it } from "vitest";
import { bridgePlan, hasSessionCookie, safePath, type BridgeRequest } from "@/lib/bridge/plan";

const config = { site: "https://playllu.com", oldHosts: "hrajfotbal.com, www.hrajfotbal.com" };
const ask = (request: Partial<BridgeRequest>, settings = config) =>
  bridgePlan({ host: "www.hrajfotbal.com", method: "GET", pathname: "/", search: "", hasSession: false, ...request }, settings);

describe("the old address", () => {
  it("opens Prague from its front pages and keeps the ad's tags", () => {
    expect(ask({ search: "?utm_source=meta" })).toEqual({ kind: "redirect", url: "https://playllu.com/prague?utm_source=meta" });
    expect(ask({ pathname: "/games" })).toEqual({ kind: "redirect", url: "https://playllu.com/prague" });
  });

  it("opens the same game for a link shared in WhatsApp", () => {
    expect(ask({ pathname: "/game/20" })).toEqual({ kind: "redirect", url: "https://playllu.com/game/20" });
  });

  it("asks for a code first when the player is signed in", () => {
    expect(ask({ pathname: "/account", hasSession: true })).toEqual({ kind: "handoff", next: "/account" });
  });

  it("keeps answering Stripe, sign-in links and submitted forms itself", () => {
    for (const pathname of ["/api/stripe/webhook", "/auth/callback", "/bridge/out"]) expect(ask({ pathname })).toBeNull();
    expect(ask({ pathname: "/game/20/book", method: "POST" })).toBeNull();
  });
});

describe("a city's short address", () => {
  it("opens the city, and any other page as itself", () => {
    expect(ask({ host: "prague.playllu.com" })).toEqual({ kind: "redirect", url: "https://playllu.com/prague" });
    expect(ask({ host: "prague.playllu.com", pathname: "/game/20" })).toEqual({ kind: "redirect", url: "https://playllu.com/game/20" });
  });

  it("leaves www, hq and the site itself alone", () => {
    for (const host of ["www.playllu.com", "hq.playllu.com", "playllu.com", "notplayllu.com"]) expect(ask({ host })).toBeNull();
  });
});

describe("before go-live", () => {
  it("does nothing on hrajfotbal.com while no old address is named", () => {
    expect(ask({}, { site: "https://www.hrajfotbal.com", oldHosts: "" })).toBeNull();
    expect(ask({ hasSession: true }, { site: undefined as unknown as string, oldHosts: "www.hrajfotbal.com" })).toBeNull();
  });
});

it("recognises a login cookie, whole or in pieces", () => {
  expect(hasSessionCookie(["hf_locale", "sb-abc-auth-token.0"])).toBe(true);
  expect(hasSessionCookie(["sb-abc-auth-token"])).toBe(true);
  expect(hasSessionCookie(["sb-abc-auth-token-code-verifier", "pl_city"])).toBe(false);
});

it("only ever returns to a page of this site", () => {
  expect(safePath("/game/20?x=1")).toBe("/game/20?x=1");
  for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "", null]) expect(safePath(bad)).toBe("/");
});
