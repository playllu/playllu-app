import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { issueHandoff } from "@/lib/bridge/handoff";
import { HANDOFF_PARAM, safePath } from "@/lib/bridge/plan";

/**
 * On the OLD address: a signed-in player leaves for the new one with a code.
 *
 * A login that turns out to be stale, or a code that cannot be written, still
 * moves the player on. They arrive signed out, which is a nuisance; being kept
 * on an address that no longer serves them would be a dead end.
 */
export async function GET(request: NextRequest) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!site || !process.env.BRIDGE_HOSTS) return new NextResponse(null, { status: 404 });

  const next = safePath(request.nextUrl.searchParams.get("next"));
  const user = await getSessionUser();
  const code = user ? await issueHandoff(user.id) : null;
  const target = code
    ? `${site}/bridge/in?${new URLSearchParams({ [HANDOFF_PARAM]: code, next })}`
    : `${site}${next}`;

  return NextResponse.redirect(target, { status: 307, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
