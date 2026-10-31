import { DEMO_CLAIM_RETENTION_DAYS, DEMO_TTL_MS, demoExpiry } from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

// Vercel Cron calls this daily with `Authorization: Bearer $CRON_SECRET`. Deleting the user cascades to its
// mirror account, bots, documents and conversations; the uploaded files live in storage and go separately.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = createAdminClient();
  const cutoff = Date.now() - DEMO_TTL_MS;
  let deleted = 0;

  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const expired = data.users.filter((u) => {
      const old = new Date(u.created_at).getTime() < cutoff;
      const expiry = demoExpiry(u);
      const neverConfirmed = !u.email_confirmed_at && u.user_metadata?.signup_flow === "demo";
      return (expiry && expiry.getTime() <= Date.now()) || (old && (u.is_anonymous || neverConfirmed));
    });

    for (const u of expired) {
      const { data: docs } = await db.from("documents").select("storage_path, bots!inner(user_id)").eq("bots.user_id", u.id);
      if (docs?.length) await db.storage.from("documents").remove(docs.map((d) => d.storage_path));
      const { error: delError } = await db.auth.admin.deleteUser(u.id);
      if (delError) console.error("[cron] demo cleanup failed", u.id, delError);
      else deleted++;
    }
    if (data.users.length < 200) break;
  }

  await db
    .from("demo_claims")
    .delete()
    .lt("requested_at", new Date(Date.now() - DEMO_CLAIM_RETENTION_DAYS * 86_400_000).toISOString());

  console.log("[cron] clean-demo", { deleted });
  return Response.json({ deleted });
}
