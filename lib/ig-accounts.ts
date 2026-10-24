import "server-only";
import { decrypt, encrypt } from "./crypto";
import { IgApiError, refreshToken } from "./instagram";
import type { createAdminClient } from "./supabase/admin";

type Db = ReturnType<typeof createAdminClient>;
type Account = { id: string; access_token: string; token_expires_at: string };

// Long-lived tokens last 60 days. The daily cron refreshes inside this window; the webhook uses a shorter one as a backstop.
export const CRON_REFRESH_WINDOW_MS = 20 * 24 * 60 * 60 * 1000;
const WEBHOOK_REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export async function refreshAccountToken(db: Db, account: Account) {
  const fresh = await refreshToken(decrypt(account.access_token));
  await db
    .from("ig_accounts")
    .update({ access_token: encrypt(fresh.accessToken), token_expires_at: fresh.expiresAt.toISOString() })
    .eq("id", account.id);
  return fresh.accessToken;
}

export async function ensureFreshToken(db: Db, account: Account) {
  const token = decrypt(account.access_token);
  if (new Date(account.token_expires_at).getTime() - Date.now() > WEBHOOK_REFRESH_WINDOW_MS) return token;

  try {
    return await refreshAccountToken(db, account);
  } catch (err) {
    console.error("[ig] token refresh failed", account.id, err);
    await flagIfTokenInvalid(db, account.id, err);
    return token;
  }
}

export async function flagIfTokenInvalid(db: Db, accountId: string, err: unknown) {
  if (err instanceof IgApiError && err.tokenInvalid) {
    await db.from("ig_accounts").update({ needs_reconnect: true }).eq("id", accountId);
  }
}
