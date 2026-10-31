import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encrypt } from "@/lib/crypto";
import { isDemoUser } from "@/lib/demo";
import { exchangeCode, getProfile, subscribeToMessages } from "@/lib/instagram";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function back(request: Request, status: string) {
  return NextResponse.redirect(new URL(`/dashboard/cuenta?ig=${status}`, request.url));
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("ig_oauth_state")?.value;
  cookieStore.delete("ig_oauth_state");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  if (isDemoUser(user)) return NextResponse.redirect(new URL("/dashboard/cuenta", request.url));

  const code = params.get("code");
  if (!code || !expectedState || params.get("state") !== expectedState) return back(request, "error");

  try {
    const { accessToken, expiresAt } = await exchangeCode(code);
    const profile = await getProfile(accessToken);
    if (profile.account_type !== "BUSINESS") return back(request, "not_business");
    const db = createAdminClient();

    const { data: existing } = await db
      .from("ig_accounts")
      .select("user_id")
      .eq("ig_user_id", profile.user_id)
      .maybeSingle();
    if (existing && existing.user_id !== user.id) return back(request, "taken");

    await subscribeToMessages(accessToken);
    const { error } = await db.from("ig_accounts").upsert(
      {
        user_id: user.id,
        ig_user_id: profile.user_id,
        username: profile.username,
        access_token: encrypt(accessToken),
        token_expires_at: expiresAt.toISOString(),
        needs_reconnect: false,
      },
      { onConflict: "ig_user_id" },
    );
    if (error) throw error;

    // First-time users continue the guided setup; everyone else goes back to the panel.
    const { count } = await db
      .from("bots")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("active", true);
    if (!count) return NextResponse.redirect(new URL("/dashboard/empezar?paso=2", request.url));
    return back(request, "connected");
  } catch (err) {
    console.error("[oauth] instagram connect failed", err);
    return back(request, "error");
  }
}
