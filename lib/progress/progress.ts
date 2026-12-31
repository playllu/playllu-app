/**
 * Compliments, XP, levels and accomplishments, as the database counts them.
 *
 * NO NUMBER IS DECIDED HERE. What a game is worth, where a level starts and how
 * often a free game comes are in `20261231100000_xp_and_kudos.sql`, which also
 * gives the rewards; a second copy in the app would be the one that is wrong.
 */
export const ACCOMPLISHMENTS = ["games", "streak", "kudos", "met", "pitches", "guests"] as const;
export type AccomplishmentKey = (typeof ACCOMPLISHMENTS)[number];

export const KUDOS_KINDS = [
  "passing", "finishing", "defending", "goalkeeping", "workrate", "vibes", "setting", "spiking",
  "blocking", "digging", "serving", "shooting", "rebounding",
] as const;
export type KudosKind = (typeof KUDOS_KINDS)[number];

/** What can be said after a game of each sport: `kudos_kinds()` in the database, which refuses anything else. */
const SPORT_KINDS: Readonly<Record<string, readonly KudosKind[]>> = {
  football: ["passing", "finishing", "defending", "goalkeeping", "workrate", "vibes"],
  volleyball: ["setting", "spiking", "blocking", "digging", "serving", "vibes"],
  basketball: ["passing", "shooting", "defending", "rebounding", "workrate", "vibes"],
};

export function kudosKinds(sport: string | null | undefined): readonly KudosKind[] {
  return SPORT_KINDS[sport ?? "football"] ?? SPORT_KINDS.football;
}

/** `kudos_per_player` in the database. */
export const MAX_KUDOS_PER_PLAYER = 3;

export type LevelReward = "ring_sand" | "ring_terracotta" | "ring_gold" | "pass_discount";

export interface Accomplishment {
  key: AccomplishmentKey;
  value: number;
  /** The three steps, and what each is worth. */
  goals: readonly number[];
  xp: readonly number[];
}

export interface Progress {
  xp: number;
  level: number;
  levelFrom: number;
  /** Null at the last level. */
  levelTo: number | null;
  nextReward: LevelReward | null;
  accomplishments: Accomplishment[];
  kudos: { kind: KudosKind; count: number }[];
}

export interface OwnProgress extends Progress {
  freeGamesReady: number;
  freeGamesTaken: number;
  passDiscountReady: boolean;
  rules: {
    game: number;
    week_in_a_row: number;
    guest: number;
    guests_max: number;
    kudos_received: number;
    kudos_received_max: number;
    kudos_given: number;
    free_game_every: number;
    pass_discount_percent: number;
  };
  levels: { level: number; needs: number; reward: LevelReward | null }[];
}

/** How many of an accomplishment's steps are done. */
export function stepsDone({ value, goals }: Pick<Accomplishment, "value" | "goals">): number {
  return goals.filter((goal) => value >= goal).length;
}

/** How far between two marks, 0 to 100. Full when there is no next mark. */
export function percentBetween(value: number, from: number, to: number | null): number {
  if (to === null || to <= from) return 100;
  return Math.min(100, Math.max(0, Math.round(((value - from) / (to - from)) * 100)));
}

/** XP collected towards the next free game: what is left once those already earned are taken off. */
export function towardsFreeGame({ xp, rules }: Pick<OwnProgress, "xp" | "rules">): number {
  return xp % rules.free_game_every;
}

/** What a pass costs with the level's discount. Rounds as `begin_discounted_pass_purchase` does. */
export function discountedPrice(price: number, percent: number): number {
  return Math.round((price * (100 - percent)) / 100);
}

export type Ring = "sand" | "terracotta" | "gold";

/** The ring round a photo: from level 2 in sand, 4 in terracotta, 6 in gold. */
export function ringFor(level: number | null | undefined): Ring | null {
  if (!level || level < 2) return null;
  return level < 4 ? "sand" : level < 6 ? "terracotta" : "gold";
}

export const RING_CLASS: Readonly<Record<Ring, string>> = {
  sand: "ring-2 ring-sand ring-offset-2 ring-offset-surface",
  terracotta: "ring-2 ring-volt ring-offset-2 ring-offset-surface",
  gold: "ring-2 ring-warn ring-offset-2 ring-offset-surface",
};

/** On a profile the photo's own border is the ring. */
export const RING_BORDER: Readonly<Record<Ring | "none", string>> = {
  none: "border-bark",
  sand: "border-sand",
  terracotta: "border-volt",
  gold: "border-warn",
};
