"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Starts the free demo: an anonymous session plus a read-only mirror of the showcase Instagram account.
export async function startDemo() {
  const sourceId = process.env.DEMO_IG_ACCOUNT_ID;
  if (!sourceId) redirect("/login?modo=registro");

  const db = createAdminClient();
  const { data: source } = await db.from("ig_accounts").select("id, username").eq("id", sourceId).maybeSingle();
  if (!source) redirect("/login?modo=registro");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) redirect("/login?demo=error");

  // The mirror has its own unique ig_user_id, so no webhook event can ever match it.
  await db.from("ig_accounts").insert({
    user_id: data.user.id,
    ig_user_id: `demo:${data.user.id}`,
    username: source.username,
    access_token: "demo",
    token_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    is_demo: true,
    demo_source_id: source.id,
  });

  redirect("/dashboard/bot/nuevo");
}
