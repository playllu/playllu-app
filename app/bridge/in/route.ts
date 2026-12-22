import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { redeemHandoff } from "@/lib/bridge/handoff";
import { HANDOFF_PARAM, safePath } from "@/lib/bridge/plan";
import { createServerSupabaseClient } from "@/lib/supabase/clients";

/**
 * On the NEW address: the code becomes a session, and the player lands on the
 * page they asked for with a clean URL.
 *
 * SOMEONE ALREADY SIGNED IN HERE STAYS WHO THEY ARE. A link can be sent by
 * anybody, and opening one must never swap a player into another account.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get(HANDOFF_PARAM);

  if (code && !(await getSessionUser())) {
    const token = await redeemHandoff(code);
    if (token) {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.verifyOtp({ token_hash: token, type: "magiclink" });
      if (error) console.error("login handoff was not accepted", error.message);
    }
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? request.nextUrl.origin;
  return NextResponse.redirect(`${site}${safePath(searchParams.get("next"))}`, {
    status: 307,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
