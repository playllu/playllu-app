import { NextResponse } from "next/server";
import { getCurrentPlayer } from "@/lib/auth/session";
import { siteOrigin } from "@/lib/auth/origin";
import { testAccountsOn } from "@/lib/preview/testAccounts";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/clients";

const GAMES_AT_ONCE = 5;

/**
 * Puts the signed-in tester into the latest finished games of their city.
 * Preview only: `preview_finished_games` is in the test database and in no migration.
 */
export async function POST(): Promise<NextResponse> {
  if (!testAccountsOn()) return new NextResponse(null, { status: 404 });
  const origin = await siteOrigin();
  const player = await getCurrentPlayer();
  if (!player) return NextResponse.redirect(new URL("/login?next=%2Faccount", origin), 303);

  const { error } = await createServiceRoleSupabaseClient().rpc("preview_finished_games" as never, {
    p_player: player.id,
    p_games: GAMES_AT_ONCE,
  } as never);
  if (error) console.error("adding finished test games failed", error.message);
  return NextResponse.redirect(new URL("/account", origin), 303);
}
