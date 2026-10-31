import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { randomInt } from "node:crypto";
import { Logo } from "@/components/ui";
import { demoApprovalOpen, normalizeEmail, privateHash } from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/server";
import { ConfirmDevice } from "./confirm-device";

export const metadata: Metadata = { title: "Confirma tu dispositivo · AgentIG" };

// Three numbers, one real, in a random order: having to pick proves the person can see the waiting screen.
async function Chooser() {
  const { user } = await requireUser();
  const { data: claim } = await createAdminClient()
    .from("demo_claims")
    .select("match_code, started_at")
    .eq("email_hash", privateHash(normalizeEmail(user.email ?? "")))
    .not("wait_token_hash", "is", null)
    .maybeSingle();
  if (!claim?.match_code || !demoApprovalOpen(claim.started_at)) {
    redirect("/dashboard/bot/nuevo");
  }

  const options = new Set([claim.match_code]);
  while (options.size < 3) options.add(String(randomInt(10, 100)));
  const shuffled = [...options].map((o) => ({ o, k: randomInt(1000) })).sort((a, b) => a.k - b.k).map(({ o }) => o);
  return <ConfirmDevice options={shuffled} />;
}

export default function ConfirmDevicePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-12">
      <Logo />
      <Suspense>
        <Chooser />
      </Suspense>
    </main>
  );
}
