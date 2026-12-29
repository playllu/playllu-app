import { describe, expect, it } from "vitest";
import { rosterSummary } from "@/lib/roster/summary";

const player = (nickname: string, gamesPlayed: number | null) => ({ nickname, gamesPlayed, isGuest: false });
const guest = { nickname: null, gamesPlayed: null, isGuest: true };

describe("rosterSummary", () => {
  it("counts everyone, each country once, and first games", () => {
    // Arrange
    const seats = [player("Dan", 3), player("Marco", 0), player("Ondra", 0), guest];
    const countries = new Map([["Dan", "CZ"], ["Ondra", "CZ"], ["Marco", "IT"]]);

    // Act
    const summary = rosterSummary(seats, countries);

    // Assert
    expect(summary).toEqual({ players: 4, nationalities: 2, firstTimers: 2 });
  });

  it("does not guess: an unknown country or history is not counted", () => {
    expect(rosterSummary([player("Dan", null), guest], new Map())).toEqual({ players: 2, nationalities: 0, firstTimers: 0 });
  });
});
