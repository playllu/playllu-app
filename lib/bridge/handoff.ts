import { createHash, randomBytes } from "node:crypto";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/clients";

/** Only the hash is ever stored; the code itself exists in one redirect. */
function hash(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

/** A one-time code for a player this server has just verified, or null if it could not be kept. */
export async function issueHandoff(authUserId: string): Promise<string | null> {
  const code = randomBytes(32).toString("base64url");
  const { error } = await createServiceRoleSupabaseClient().rpc("create_login_handoff", {
    p_auth_user_id: authUserId,
    p_code_hash: hash(code),
  });
  if (error) console.error("login handoff could not be issued", error.message);
  return error ? null : code;
}

/**
 * What the new address trades a code for: a sign-in token, used at once by the
 * same request and never sent to the browser. No email goes out: `generateLink`
 * only makes what an email would have carried.
 */
export async function redeemHandoff(code: string): Promise<string | null> {
  const service = createServiceRoleSupabaseClient();
  const { data: authUserId, error } = await service.rpc("consume_login_handoff", { p_code_hash: hash(code) });
  if (error) console.error("login handoff could not be checked", error.message);
  if (error || !authUserId) return null;

  const { data: found } = await service.auth.admin.getUserById(authUserId);
  if (!found.user?.email) return null;

  const { data: link, error: linkError } = await service.auth.admin.generateLink({
    type: "magiclink",
    email: found.user.email,
  });
  if (linkError) console.error("login handoff could not be redeemed", linkError.message);
  return link?.properties?.hashed_token ?? null;
}
