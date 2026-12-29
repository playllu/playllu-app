import { describe, expect, it, vi } from "vitest";

/** Playllu is football and volleyball, so its booking words fit both. */
describe("words for any sport", () => {
  it("changes them on Playllu and leaves Hraj Fotbal alone", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_BRAND", "playllu");
    vi.resetModules();
    const playllu = (await import("@/lib/i18n/resolve")).resolveStrings("en");
    vi.stubEnv("NEXT_PUBLIC_SITE_BRAND", "");
    vi.resetModules();
    const hraj = (await import("@/lib/i18n/resolve")).resolveStrings("en");
    vi.unstubAllEnvs();

    expect(playllu.booking.partyLimited).toBe("Only {n} more can fit in this game.");
    expect(playllu.profile.statHoursMany).toBe("hours played");
    expect(hraj.booking.partyLimited).toBe("Only {n} more can fit on this pitch.");
  });
});
