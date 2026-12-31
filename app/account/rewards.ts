"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/clients";

export interface ClaimState {
  status: "idle" | "claimed" | "error";
}

/** `claim_free_game` decides whether it was earned, and gives it once. */
export async function claimFreeGameAction(): Promise<ClaimState> {
  const { error } = await (await createServerSupabaseClient()).rpc("claim_free_game");
  if (error) {
    console.error("claim_free_game failed", error.message);
    return { status: "error" };
  }
  revalidatePath("/account");
  return { status: "claimed" };
}
