import "server-only";
import { decrypt } from "./crypto";
import { getCustomerProfile } from "./instagram";
import { createAdminClient } from "./supabase/admin";

// Profile pictures are signed CDN links that expire after a few days.
export const PROFILE_TTL_MS = 2 * 24 * 60 * 60 * 1000;

export function profileIsStale(fetchedAt: string | null) {
  return !fetchedAt || Date.now() - Date.parse(fetchedAt) > PROFILE_TTL_MS;
}

export async function syncCustomerProfile(conversationId: string, igsid: string, accessToken: string) {
  const db = createAdminClient();
  try {
    const p = await getCustomerProfile(accessToken, igsid);
    await db
      .from("conversations")
      .update({
        customer_name: p.name ?? null,
        customer_username: p.username ?? null,
        customer_pic: p.profile_pic ?? null,
        customer_followers: p.follower_count ?? null,
        customer_follows_you: p.is_user_follow_business ?? null,
        you_follow_customer: p.is_business_follow_user ?? null,
        customer_verified: p.is_verified_user ?? null,
        profile_fetched_at: new Date().toISOString(),
      })
      .eq("id", conversationId);
  } catch (err) {
    // Still stamp the attempt, so a customer who blocked the account isn't retried on every page load.
    console.error("[profiles] fetch failed", conversationId, err);
    await db.from("conversations").update({ profile_fetched_at: new Date().toISOString() }).eq("id", conversationId);
  }
}

// Fills in profiles for conversations the inbox is showing, using each bot's Instagram token.
export async function syncStaleProfiles(conversationIds: string[]) {
  if (!conversationIds.length) return;
  const { data } = await createAdminClient()
    .from("conversations")
    .select("id, ig_sender_id, bots(ig_accounts(access_token))")
    .in("id", conversationIds);
  for (const c of data ?? []) {
    // Both relations are many-to-one, so PostgREST returns objects; the untyped client infers arrays.
    const bot = c.bots as unknown as { ig_accounts: { access_token: string } | null } | null;
    const token = bot?.ig_accounts?.access_token;
    if (token) await syncCustomerProfile(c.id, c.ig_sender_id, decrypt(token));
  }
}
