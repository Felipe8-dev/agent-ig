"use server";

import { redirect } from "next/navigation";
import { ensureDemoAccount } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

// Starts the free demo: an anonymous session plus a read-only copy of the showcase Instagram account.
export async function startDemo() {
  if (!process.env.DEMO_IG_ACCOUNT_ID) redirect("/login?modo=registro");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) redirect("/login?demo=error");

  if (!(await ensureDemoAccount(data.user.id))) {
    await supabase.auth.signOut();
    redirect("/login?demo=error");
  }
  redirect("/dashboard/bot/nuevo");
}
