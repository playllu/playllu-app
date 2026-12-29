import type { RosterAvatar } from "@/lib/games/queries";

export interface RosterSummary {
  /** Everyone with a spot, guests included. */
  players: number;
  /** Different countries among the players who set one. */
  nationalities: number;
  /** Players for whom this is their first game. A guest's history is unknown, so they are not counted. */
  firstTimers: number;
}

/** The line above "Who's playing". It counts only what is known. */
export function rosterSummary(
  seats: readonly Pick<RosterAvatar, "nickname" | "isGuest" | "gamesPlayed">[],
  countries: ReadonlyMap<string, string>,
): RosterSummary {
  const players = seats.filter((seat) => !seat.isGuest && seat.nickname);
  return {
    players: seats.length,
    nationalities: new Set(players.flatMap((seat) => countries.get(seat.nickname!) ?? [])).size,
    firstTimers: players.filter((seat) => seat.gamesPlayed === 0).length,
  };
}
