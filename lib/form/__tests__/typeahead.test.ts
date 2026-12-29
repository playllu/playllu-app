import { describe, expect, it } from "vitest";
import { typeahead } from "@/lib/form/typeahead";

const NAMES = ["Austria", "Česko", "Chile", "Cuba", "Thailand", "Togo"];

describe("typing in a list", () => {
  it("jumps to the first name with that letter", () => {
    expect(typeahead(NAMES, "t", -1)).toBe(4);
  });

  it("walks through them when the letter is pressed again", () => {
    expect(typeahead(NAMES, "c", -1)).toBe(1);
    expect(typeahead(NAMES, "cc", 1)).toBe(2);
    expect(typeahead(NAMES, "ccc", 2)).toBe(3);
    expect(typeahead(NAMES, "cccc", 3)).toBe(1);
  });

  it("narrows as a name is spelled, from the row it is on", () => {
    expect(typeahead(NAMES, "th", 4)).toBe(4);
    expect(typeahead(NAMES, "to", 4)).toBe(5);
  });

  it("ignores accents and case, and stays put when nothing matches", () => {
    expect(typeahead(NAMES, "CES", 0)).toBe(1);
    expect(typeahead(NAMES, "x", 2)).toBe(-1);
    expect(typeahead(NAMES, "", 2)).toBe(-1);
  });
});
