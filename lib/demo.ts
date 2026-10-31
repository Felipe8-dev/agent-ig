import "server-only";
import { createHmac } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "./supabase/admin";

// A trial starts when the visitor confirms their email, and ends DEMO_TTL_MS later.
export const DEMO_HOURS = 48;
export const DEMO_TTL_MS = DEMO_HOURS * 60 * 60 * 1000;
export const DEMO_MAX_BOTS = 3;
export const DEMO_MAX_TEST_MESSAGES = 150;

// One trial per email in this period. A request's hash is kept a bit longer so abuse can still be counted.
export const DEMO_COOLDOWN_DAYS = 30;
export const DEMO_CLAIM_RETENTION_DAYS = 90;
export const DEMOS_PER_IP_PER_DAY = 3;
// A confirmation link lasts about an hour; the margin covers a resent email.
export const DEMO_PENDING_MS = 2 * 60 * 60 * 1000;

// The browser waiting for the emailed link, and how long the number-matching step stays open.
export const DEMO_WAIT_COOKIE = "demo_wait";
export const DEMO_APPROVAL_MS = 15 * 60 * 1000;

export function demoApprovalOpen(startedAt: string | null) {
  return Boolean(startedAt) && Date.now() - Date.parse(startedAt!) <= DEMO_APPROVAL_MS;
}

export const DEMO_BLOCKED = "En la prueba no se puede hacer esto. Crea tu cuenta para conectar tu propio Instagram.";

// app_metadata is only writable server-side, so a visitor can't fake or extend this.
export function demoExpiry(user: Pick<User, "app_metadata">) {
  const value = user.app_metadata?.demo_expires_at;
  return typeof value === "string" ? new Date(value) : null;
}

export function demoHoursLeft(user: Pick<User, "app_metadata">) {
  const expiry = demoExpiry(user);
  return expiry ? Math.ceil((expiry.getTime() - Date.now()) / 3_600_000) : 0;
}

// is_anonymous covers sessions opened before the trial required an email.
export function isDemoUser(user: User) {
  return user.is_anonymous === true || demoExpiry(user) !== null;
}

const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com",
  "dispostable.com",
  "emailondeck.com",
  "fakeinbox.com",
  "getnada.com",
  "guerrillamail.com",
  "maildrop.cc",
  "mailinator.com",
  "mintemail.com",
  "moakt.com",
  "sharklasers.com",
  "temp-mail.org",
  "tempmail.com",
  "tempmail.net",
  "throwawaymail.com",
  "trashmail.com",
  "yopmail.com",
]);

export function isDisposableEmail(email: string) {
  return DISPOSABLE_DOMAINS.has(email.split("@")[1]?.toLowerCase() ?? "");
}

// foo+1@gmail.com and f.o.o@gmail.com reach the same inbox, so they count as one trial.
export function normalizeEmail(email: string) {
  const [rawLocal, rawDomain = ""] = email.trim().toLowerCase().split("@");
  const domain = rawDomain === "googlemail.com" ? "gmail.com" : rawDomain;
  const local = rawLocal.split("+")[0];
  return `${domain === "gmail.com" ? local.replaceAll(".", "") : local}@${domain}`;
}

export function privateHash(value: string) {
  return createHmac("sha256", process.env.ENCRYPTION_KEY!).update(value).digest("hex");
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
