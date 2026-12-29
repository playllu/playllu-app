import { describe, expect, it } from "vitest";
import { cs } from "@/lib/i18n/cs";
import { ru } from "@/lib/i18n/ru";
import { uk } from "@/lib/i18n/uk";
import { playlluNames } from "@/lib/playllu/names";
import { strings } from "@/lib/strings";

describe("playlluNames", () => {
  it("leaves no Hraj Fotbal in any language", () => {
    for (const table of [strings, cs, ru, uk]) expect(JSON.stringify(playlluNames(table))).not.toContain("Hraj Fotbal");
  });

  it("keeps the Czech instruction to play football, and the working email addresses", () => {
    expect(playlluNames("Hraj fotbal")).toBe("Hraj fotbal");
    expect(playlluNames("support@hrajfotbal.com")).toBe("support@hrajfotbal.com");
  });

  it("spells organiser one way", () => {
    expect(playlluNames("The organizer. Organizer")).toBe("The organiser. Organiser");
  });

  it("does not change the table it was given", () => {
    playlluNames(strings);
    expect(strings.meta.title).toContain("Hraj Fotbal");
  });
});
