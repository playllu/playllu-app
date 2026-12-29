import { adminCity } from "@/lib/admin/city";
import { readByIds } from "@/lib/admin/money/readAll";
import { isPlayllu } from "@/lib/brand";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/clients";

/** The rows whose game is in the city the admin is looking at. Hraj Fotbal has one city, so all of them. */
export async function ofAdminCity<Row extends { game_id: string }>(rows: Row[]): Promise<Row[]> {
  if (!isPlayllu() || rows.length === 0) return rows;
  const city = await adminCity();
  const service = createServiceRoleSupabaseClient();
  const games = await readByIds("games of the city", [...new Set(rows.map((row) => row.game_id))], (ids) =>
    service.from("games").select("id").in("id", ids).eq("city", city),
  );
  const here = new Set(games.map((game) => game.id));
  return rows.filter((row) => here.has(row.game_id));
}
