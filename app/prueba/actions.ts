"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { randomBytes, randomInt } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import {
  DEMOS_PER_IP_PER_DAY,
  DEMO_COOLDOWN_DAYS,
  DEMO_PENDING_MS,
  DEMO_TTL_MS,
  DEMO_WAIT_COOKIE,
  demoApprovalOpen,
  demoExpiry,
  ensureDemoAccount,
  isDisposableEmail,
  normalizeEmail,
  privateHash,
} from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/server";

export type TrialState = { error?: string; sentTo?: string; matchCode?: string; alreadyUsed?: boolean } | undefined;

const RATE_LIMITED = "Demasiados intentos en poco tiempo. Espera unos minutos y vuelve a intentarlo.";
const GENERIC_ERROR = "No se pudo enviar el enlace. Intenta de nuevo.";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido.").max(254),
  accepted: z.literal("on", { error: "Confirma que entiendes que la cuenta es temporal." }),
});

export async function startTrial(_prev: TrialState, formData: FormData): Promise<TrialState> {
  if (!process.env.DEMO_IG_ACCOUNT_ID) return { error: "La prueba gratis no está disponible ahora mismo." };

  const parsed = schema.safeParse({ email: formData.get("email"), accepted: formData.get("accepted") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email } = parsed.data;

  // Issued for every request, real account or not, so the answer never reveals who has an account. Only a new
  // trial's token is stored, so for an existing account the browser just keeps waiting.
  const waitToken = randomBytes(32).toString("base64url");
  const matchCode = String(randomInt(10, 100));

  const db = createAdminClient();
  const { data: exists, error: lookupError } = await db.rpc("confirmed_user_exists", { p_email: email });
  if (lookupError) {
    console.error("[trial] user lookup failed", lookupError);
    return { error: GENERIC_ERROR };
  }

  // An existing account just gets a normal access link. It never becomes a trial, and the answer
  // is the same as for a new email, so the form can't reveal who has an account.
  if (!exists) {
    if (isDisposableEmail(email)) return { error: "Usa un correo real: no aceptamos correos temporales." };

    const emailHash = privateHash(normalizeEmail(email));
    const { data: claim } = await db.from("demo_claims").select("started_at").eq("email_hash", emailHash).maybeSingle();
    const cooldownStart = Date.now() - DEMO_COOLDOWN_DAYS * 86_400_000;
    if (claim?.started_at && Date.parse(claim.started_at) > cooldownStart) {
      return {
        alreadyUsed: true,
        error: `Este correo ya usó su prueba gratis. Podrá repetirla ${DEMO_COOLDOWN_DAYS} días después de haberla empezado, o puedes crear tu cuenta ahora.`,
      };
    }

    const requestHeaders = await headers();
    const ip = requestHeaders.get("x-real-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ipHash = ip ? privateHash(ip) : null;
    if (ipHash) {
      const { count } = await db
        .from("demo_claims")
        .select("email_hash", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .neq("email_hash", emailHash)
        .gte("requested_at", new Date(Date.now() - 86_400_000).toISOString());
      if ((count ?? 0) >= DEMOS_PER_IP_PER_DAY) return { error: RATE_LIMITED };
    }

    const { error: claimError } = await db.from("demo_claims").upsert({
      email_hash: emailHash,
      ip_hash: ipHash,
      requested_at: new Date().toISOString(),
      started_at: null,
      wait_token_hash: privateHash(waitToken),
      match_code: matchCode,
      approved_at: null,
      approved_user_id: null,
    });
    if (claimError) {
      console.error("[trial] claim failed", claimError);
      return { error: GENERIC_ERROR };
    }
  }

  // Implicit flow puts the session in the link itself, so it works when opened on another device or browser.
  const otpClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
  const { error } = await otpClient.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      data: { signup_flow: "demo" },
    },
  });
  if (error) {
    console.error("[trial] email failed", error.status, error.code);
    return { error: error.status === 429 ? RATE_LIMITED : GENERIC_ERROR };
  }
  (await cookies()).set(DEMO_WAIT_COOKIE, waitToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: DEMO_PENDING_MS / 1000,
    path: "/",
  });
  return { sentTo: email, matchCode };
}

// Runs right after any email link is opened; only a sign-up that went through the trial form starts a trial.
export async function claimTrial() {
  const { user } = await requireUser();
  if (demoExpiry(user) || user.app_metadata?.has_password === true || !user.email || !user.email_confirmed_at) {
    return { started: false, otherDevice: false };
  }

  const db = createAdminClient();
  const emailHash = privateHash(normalizeEmail(user.email));
  const { data: pending } = await db
    .from("demo_claims")
    .select("requested_at, wait_token_hash")
    .eq("email_hash", emailHash)
    .is("started_at", null)
    .gte("requested_at", new Date(Date.now() - DEMO_PENDING_MS).toISOString())
    .maybeSingle();
  // An account confirmed before the request is a real one and must never be scheduled for deletion.
  if (!pending || Date.parse(user.email_confirmed_at) < Date.parse(pending.requested_at)) {
    return { started: false, otherDevice: false };
  }

  const now = Date.now();
  const { data: claimed } = await db
    .from("demo_claims")
    .update({ started_at: new Date(now).toISOString() })
    .eq("email_hash", emailHash)
    .is("started_at", null)
    .select("email_hash")
    .maybeSingle();
  if (!claimed) return { started: false, otherDevice: false };

  const { error } = await db.auth.admin.updateUserById(user.id, {
    app_metadata: { ...user.app_metadata, demo_expires_at: new Date(now + DEMO_TTL_MS).toISOString() },
  });
  if (error) throw error;

  // If this fails the panel pages retry it, so the trial still starts.
  const hasAccount = await ensureDemoAccount(user.id);
  console.log("[demo] trial started", user.id, { hasAccount });

  // Opened in the browser that asked: that one is already in. Anywhere else, ask about the browser left waiting.
  const waiting = (await cookies()).get(DEMO_WAIT_COOKIE)?.value;
  const sameBrowser = Boolean(waiting) && privateHash(waiting!) === pending.wait_token_hash;
  return { started: true, otherDevice: !sameBrowser && Boolean(pending.wait_token_hash) };
}

// The number shown by the waiting browser, picked on the device that opened the emailed link. A wrong pick cancels
// the wait for good, so the number can't be guessed by trying.
export async function approveWaitingBrowser(code: string) {
  const { user } = await requireUser();
  if (!user.email) return { ok: false };

  const db = createAdminClient();
  const emailHash = privateHash(normalizeEmail(user.email));
  const { data: claim } = await db
    .from("demo_claims")
    .select("match_code, started_at")
    .eq("email_hash", emailHash)
    .not("wait_token_hash", "is", null)
    .maybeSingle();
  if (!claim || !demoApprovalOpen(claim.started_at)) return { ok: false };

  if (claim.match_code !== code) {
    await db.from("demo_claims").update({ wait_token_hash: null, match_code: null }).eq("email_hash", emailHash);
    console.warn("[demo] wrong number, waiting browser cancelled", user.id);
    return { ok: false };
  }
  await db
    .from("demo_claims")
    .update({ approved_at: new Date().toISOString(), approved_user_id: user.id, match_code: null })
    .eq("email_hash", emailHash);
  return { ok: true };
}
