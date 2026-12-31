import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { discountedPrice, KUDOS_KINDS, kudosKinds, MAX_KUDOS_PER_PLAYER, percentBetween, ringFor, stepsDone, towardsFreeGame, type OwnProgress } from "@/lib/progress/progress";
import { progressWords } from "@/lib/progress/words";
import { LOCALES } from "@/lib/i18n/locales";

const sql = readFileSync(path.resolve(__dirname, "../../../supabase/migrations/20261231100000_xp_and_kudos.sql"), "utf8");

describe("progress", () => {
  it("counts the steps that are done", () => {
    const goals = [1, 10, 50];
    expect([0, 1, 9, 10, 80].map((value) => stepsDone({ value, goals }))).toEqual([0, 1, 1, 2, 3]);
  });

  it("measures the way to the next level, and is full at the last one", () => {
    expect(percentBetween(650, 300, 1000)).toBe(50);
    expect(percentBetween(300, 300, 1000)).toBe(0);
    expect(percentBetween(25000, 20000, null)).toBe(100);
  });

  it("starts the next free game from what is left over", () => {
    const rules = { free_game_every: 2500 } as OwnProgress["rules"];
    expect(towardsFreeGame({ xp: 2600, rules })).toBe(100);
    expect(towardsFreeGame({ xp: 2499, rules })).toBe(2499);
  });

  it("prices a discounted pass in whole crowns, as the database does", () => {
    expect(discountedPrice(840, 10)).toBe(756);
    expect(discountedPrice(1879, 10)).toBe(1691);
  });

  it("gives nobody a ring at level 1", () => {
    expect([undefined, 1, 2, 3, 4, 5, 6, 7].map(ringFor)).toEqual([null, null, "sand", "sand", "terracotta", "terracotta", "gold", "gold"]);
  });

  it("offers exactly the compliments the database accepts for each sport", () => {
    for (const sport of ["volleyball", "basketball"]) {
      expect(sql).toContain(`when '${sport}' then array[${kudosKinds(sport).map((kind) => `'${kind}'`).join(", ")}]`);
    }
    expect(sql).toMatch(new RegExp(`else\\s+array\\[${kudosKinds("football").map((kind) => `'${kind}'`).join(", ")}\\]`));
    expect(sql).toContain(`10, 7, ${MAX_KUDOS_PER_PLAYER} $$`);
  });

  it("has a word for everything in every language", () => {
    for (const locale of LOCALES) {
      const words = progressWords(locale);
      expect(words.levels).toHaveLength(7);
      for (const kind of KUDOS_KINDS) expect(words.kudos[kind]).toBeTruthy();
    }
  });
});
