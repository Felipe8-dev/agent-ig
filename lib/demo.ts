import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "./supabase/admin";

// Demo visitors sign in anonymously (Supabase anonymous auth) and are wiped after DEMO_TTL_MS.
export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;
export const DEMO_MAX_BOTS = 3;
export const DEMO_MAX_TEST_MESSAGES = 40;

export const DEMO_BLOCKED = "En el demo no se puede hacer esto. Crea tu cuenta para conectar tu propio Instagram.";

export function isDemoUser(user: User) {
  return user.is_anonymous === true;
}

// Gives a demo visitor their read-only copy of the showcase account. Safe to call again: it does nothing if the
// copy exists. Returns false when the showcase account is not configured or the copy could not be made.
export async function ensureDemoAccount(userId: string) {
  const sourceId = process.env.DEMO_IG_ACCOUNT_ID;
  if (!sourceId) return false;

  const db = createAdminClient();
  const { data: mine } = await db.from("ig_accounts").select("id").eq("user_id", userId).eq("is_demo", true).maybeSingle();
  if (mine) return true;

  const { data: source } = await db.from("ig_accounts").select("id, username").eq("id", sourceId).maybeSingle();
  if (!source) {
    console.error("[demo] DEMO_IG_ACCOUNT_ID does not match any ig_accounts row");
    return false;
  }

  // The copy has its own unique ig_user_id, so no webhook event can ever match it.
  const { error } = await db.from("ig_accounts").insert({
    user_id: userId,
    ig_user_id: `demo:${userId}`,
    username: source.username,
    access_token: "demo",
    token_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    is_demo: true,
    demo_source_id: source.id,
  });
  if (error) console.error("[demo] could not create the demo account", error);
  return !error;
}
