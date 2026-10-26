import { CRON_REFRESH_WINDOW_MS, flagIfTokenInvalid, refreshAccountToken } from "@/lib/ig-accounts";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

// Vercel Cron calls this daily with `Authorization: Bearer $CRON_SECRET`.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = createAdminClient();
  const { data: accounts, error } = await db
    .from("ig_accounts")
    .select("id, access_token, token_expires_at")
    .eq("needs_reconnect", false)
    .eq("is_demo", false)
    .lt("token_expires_at", new Date(Date.now() + CRON_REFRESH_WINDOW_MS).toISOString());
  if (error) throw error;

  let refreshed = 0;
  let failed = 0;
  for (const account of accounts ?? []) {
    try {
      await refreshAccountToken(db, account);
      refreshed++;
    } catch (err) {
      failed++;
      console.error("[cron] token refresh failed", account.id, err);
      await flagIfTokenInvalid(db, account.id, err);
    }
  }

  console.log("[cron] refresh-tokens", { refreshed, failed });
  return Response.json({ refreshed, failed });
}
