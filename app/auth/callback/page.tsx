"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect } from "react";
import { claimTrial } from "@/app/prueba/actions";

// Handles both magic links (session in the URL hash, works in any browser)
// and OAuth providers (PKCE ?code=, completed in the browser that started it).
export default function AuthCallback() {
  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { detectSessionInUrl: false } },
    );
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const code = new URLSearchParams(window.location.search).get("code");
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");

    const finish = async () => {
      const { error } =
        accessToken && refreshToken
          ? await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
          : code
            ? await supabase.auth.exchangeCodeForSession(code)
            : { error: new Error("missing credentials") };
      if (error) return window.location.replace("/login?error=link");
      const trial = await claimTrial().catch((err) => {
        console.error("[auth] trial claim failed", err);
        return { started: false, otherDevice: false };
      });
      window.location.replace(trial.otherDevice ? "/prueba/confirmar" : trial.started ? "/dashboard/bot/nuevo" : "/dashboard");
    };
    finish();
  }, []);

  return <p className="m-auto flex items-center gap-2 px-4 py-16 text-sm text-muted">Iniciando sesión...</p>;
}
