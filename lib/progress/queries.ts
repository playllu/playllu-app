import { cache } from "react";
import { isPlayllu } from "@/lib/brand";
import type { OwnProgress, Progress } from "@/lib/progress/progress";
import { createServerSupabaseClient } from "@/lib/supabase/clients";

/**
 * Every reader answers "nothing" on a database without the functions, and the
 * page then shows no level rather than an error. Hraj Fotbal never asks.
 */
export const myProgress = cache(async (): Promise<OwnProgress | null> => {
  if (!isPlayllu()) return null;
  const { data, error } = await (await createServerSupabaseClient()).rpc("my_progress");
  return error ? null : (data as OwnProgress | null);
});

export async function publicProgress(nickname: string): Promise<Progress | null> {
  if (!isPlayllu()) return null;
  const { data, error } = await (await createServerSupabaseClient()).rpc("public_player_progress", { p_nickname: nickname });
  return error ? null : (data as Progress | null);
}

/** Who in this game's lineup is past level 1, by nickname. */
export async function lineupLevels(gameId: string): Promise<ReadonlyMap<string, number>> {
  if (!isPlayllu()) return new Map();
  const { data } = await (await createServerSupabaseClient()).rpc("lineup_levels", { p_game_id: gameId });
  return new Map((data ?? []).map(({ nickname, level }) => [nickname, level]));
}

export interface Teammate {
  nickname: string;
  photoPath: string | null;
  given: string[];
}

/** The people the reader can compliment for this game. Empty when they did not play in it, or it is too late. */
export async function kudosTeammates(gameId: string): Promise<Teammate[]> {
  if (!isPlayllu()) return [];
  const { data } = await (await createServerSupabaseClient()).rpc("kudos_teammates", { p_game_id: gameId });
  return (data ?? []).map((row) => ({ nickname: row.nickname, photoPath: row.photo_path, given: row.given }));
}
