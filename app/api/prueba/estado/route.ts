import { cookies } from "next/headers";
import { DEMO_APPROVAL_MS, DEMO_WAIT_COOKIE, privateHash } from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const respond = (status: "waiting" | "ready") => Response.json({ status }, { headers: { "Cache-Control": "no-store" } });

// Polled by the browser waiting on the trial form. Ready when it already has a session (the link was opened in another
// tab) or when the person who opened the link on another device picked this browser's number.
export async function GET() {
  const cookieStore = await cookies();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    cookieStore.delete(DEMO_WAIT_COOKIE);
    return respond("ready");
  }

  const token = cookieStore.get(DEMO_WAIT_COOKIE)?.value;
  if (!token) return respond("waiting");

  const db = createAdminClient();
  const tokenHash = privateHash(token);
  const cutoff = new Date(Date.now() - DEMO_APPROVAL_MS).toISOString();
  // Clearing the token as it is read makes the approval single-use.
  const { data: claim } = await db
    .from("demo_claims")
    .update({ wait_token_hash: null })
    .eq("wait_token_hash", tokenHash)
    .gte("approved_at", cutoff)
    .not("approved_user_id", "is", null)
    .select("approved_user_id")
    .maybeSingle();
  if (!claim?.approved_user_id) return respond("waiting");

  const { data: target } = await db.auth.admin.getUserById(claim.approved_user_id);
  if (!target.user?.email) return respond("waiting");

  // Mints a sign-in without sending any email, and spends it here so the session lands in this browser's cookies.
  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email: target.user.email });
  if (linkError) {
    console.error("[demo] could not sign in the waiting browser", linkError);
    return respond("waiting");
  }
  const { error } = await supabase.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (error) {
    console.error("[demo] could not sign in the waiting browser", error);
    return respond("waiting");
  }

  cookieStore.delete(DEMO_WAIT_COOKIE);
  console.log("[demo] waiting browser signed in", claim.approved_user_id);
  return respond("ready");
}
