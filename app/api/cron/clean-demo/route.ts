import { DEMO_TTL_MS } from "@/lib/demo";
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
    const expired = data.users.filter((u) => u.is_anonymous && new Date(u.created_at).getTime() < cutoff);

    for (const u of expired) {
      const { data: docs } = await db.from("documents").select("storage_path, bots!inner(user_id)").eq("bots.user_id", u.id);
      if (docs?.length) await db.storage.from("documents").remove(docs.map((d) => d.storage_path));
      const { error: delError } = await db.auth.admin.deleteUser(u.id);
      if (delError) console.error("[cron] demo cleanup failed", u.id, delError);
      else deleted++;
    }
    if (data.users.length < 200) break;
  }

  console.log("[cron] clean-demo", { deleted });
  return Response.json({ deleted });
}
