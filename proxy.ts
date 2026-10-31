import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // A trial ends exactly on time even though its data is deleted later by a daily cron.
  const demoExpiresAt = user?.app_metadata?.demo_expires_at;
  if (typeof demoExpiresAt === "string" && Date.parse(demoExpiresAt) <= Date.now()) {
    await supabase.auth.signOut({ scope: "local" });
    return withCookies(NextResponse.redirect(new URL("/prueba?vencida=1", request.url)), response);
  }

  if (!user && path.startsWith("/dashboard")) {
    return withCookies(NextResponse.redirect(new URL("/login", request.url)), response);
  }
  if (user && !user.is_anonymous && (path === "/login" || path === "/prueba")) {
    return withCookies(NextResponse.redirect(new URL("/dashboard", request.url)), response);
  }
  return response;
}

// A redirect must carry any refreshed session cookies, or the browser keeps the stale ones.
function withCookies(redirect: NextResponse, from: NextResponse) {
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/prueba", "/api/chat/:path*", "/api/instagram/connect", "/api/instagram/oauth"],
};
