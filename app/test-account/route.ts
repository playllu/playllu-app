import { NextResponse } from "next/server";
import { siteOrigin } from "@/lib/auth/origin";
import { testAccountsOn } from "@/lib/preview/testAccounts";
import { createServerSupabaseClient, createServiceRoleSupabaseClient } from "@/lib/supabase/clients";

/** Signs a tester in as a brand-new person and hands them the rest of sign-up. Preview only. */
export async function POST(): Promise<NextResponse> {
  if (!testAccountsOn()) return new NextResponse(null, { status: 404 });

  // `.invalid` can never be a real mailbox.
  const email = `test-${crypto.randomUUID().slice(0, 8)}@preview.invalid`;
  const { admin } = createServiceRoleSupabaseClient().auth;
  const created = await admin.createUser({ email, email_confirm: true });
  const link = created.error ? null : await admin.generateLink({ type: "magiclink", email });
  const token = link?.data.properties?.hashed_token;
  const signedIn = token
    ? await (await createServerSupabaseClient()).auth.verifyOtp({ token_hash: token, type: "magiclink" })
    : null;

  const origin = await siteOrigin();
  if (!signedIn || signedIn.error) {
    console.error("test account failed", created.error?.message ?? link?.error?.message ?? signedIn?.error?.message);
    return NextResponse.redirect(new URL("/auth/error", origin), 303);
  }
  return NextResponse.redirect(new URL("/signup?next=%2Fgames", origin), 303);
}
