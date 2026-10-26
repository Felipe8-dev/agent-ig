"use client";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DemoButton } from "@/components/demo-button";
import { Logo, btnPrimary, btnSecondary, field } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

type Status =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

type Mode = "login" | "signup";

const RATE_LIMITED = "Demasiados intentos en poco tiempo. Espera unos minutos y vuelve a intentarlo.";

const perks = [
  "Responde DMs al instante, las 24 horas",
  "Usa la información de tu negocio, sin inventar",
  "Modelo de IA gratuito incluido",
];

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden border-r border-line bg-panel lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -bottom-40 -left-40 size-[480px] rounded-full bg-lime/10 blur-3xl" />
        <Logo />
        <div className="relative flex flex-col gap-8">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Mientras tú atiendes tu negocio, <span className="text-limetext">tu bot atiende tus DMs.</span>
          </h2>
          <ul className="flex flex-col gap-3">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-3 text-muted">
                <span className="grid size-5 place-items-center rounded-full bg-lime text-ink">
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-zinc-600">© AgentIG</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-12">
        <div className="mb-10 lg:hidden">
          <Logo />
        </div>
        <Suspense>
          <AuthForm />
        </Suspense>
      </main>
    </div>
  );
}

function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const linkFailed = params.has("error");
  const [mode, setMode] = useState<Mode>(params.get("modo") === "registro" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function switchMode(next: Mode) {
    setMode(next);
    setStatus({ kind: "idle" });
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "busy" });
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (!error) return router.replace("/dashboard");
    // Same message for unknown email and wrong password, so the form can't be used to discover accounts.
    setStatus({
      kind: "error",
      message: error.status === 429 ? RATE_LIMITED : "Correo o contraseña incorrectos.",
    });
  }

  async function sendMagicLink(e?: React.FormEvent) {
    e?.preventDefault();
    if (!email) return setStatus({ kind: "error", message: "Escribe tu correo primero." });
    setStatus({ kind: "busy" });
    // Implicit flow puts the session in the link itself, so it works when opened on another device or browser.
    const otpClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error } = await otpClient.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (!error) return setStatus({ kind: "sent" });
    setStatus({
      kind: "error",
      message: error.status === 429 ? RATE_LIMITED : "No se pudo enviar el enlace. Intenta de nuevo.",
    });
  }

  const busy = status.kind === "busy";

  if (status.kind === "sent") {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-lime/10 text-limetext">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </span>
        <h1 className="text-2xl font-semibold">Revisa tu correo</h1>
        <p className="text-sm text-muted">
          Enviamos un enlace de acceso a <span className="text-white">{email}</span>. Ábrelo para entrar
          {mode === "signup" && "; luego podrás crear tu contraseña"}.
        </p>
        <button type="button" onClick={() => setStatus({ kind: "idle" })} className="text-sm text-limetext hover:underline">
          Usar otro correo
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {mode === "login" ? "Bienvenido de vuelta" : "Crea tu cuenta"}
        </h1>
        <p className="text-sm text-muted">
          {mode === "login"
            ? "Entra para administrar tus bots."
            : "Solo necesitas tu correo. Te enviamos un enlace para entrar, sin contraseña."}
        </p>
      </div>

      <div className="grid grid-cols-2 rounded-xl border border-line bg-panel p-1 text-sm font-medium">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`rounded-lg py-2 transition ${mode === m ? "bg-lime text-ink" : "text-muted hover:text-white"}`}
          >
            {m === "login" ? "Entrar" : "Crear cuenta"}
          </button>
        ))}
      </div>

      {params.get("demo") === "error" && status.kind === "idle" && (
        <p className="rounded-xl border border-red-900/60 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-300">
          No se pudo abrir el demo ahora. Intenta de nuevo en unos minutos.
        </p>
      )}

      {linkFailed && status.kind === "idle" && (
        <p className="rounded-xl border border-red-900/60 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-300">
          El enlace no es válido o ya venció. Pide uno nuevo y usa el último correo que te llegue.
        </p>
      )}

      {mode === "login" ? (
        <>
          <form onSubmit={signInWithPassword} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Correo</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@negocio.com"
                className={field}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Contraseña</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={field}
              />
            </label>
            <button disabled={busy} className={`${btnPrimary} mt-1`}>
              {busy ? "Un momento..." : "Entrar"}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-zinc-600">
            <span className="h-px flex-1 bg-line" /> o <span className="h-px flex-1 bg-line" />
          </div>

          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => sendMagicLink()} disabled={busy} className={btnSecondary}>
              Enviarme un enlace de acceso
            </button>
            <p className="text-center text-xs text-zinc-500">¿Olvidaste tu contraseña o no tienes una? Usa el enlace.</p>
          </div>
        </>
      ) : (
        <form onSubmit={sendMagicLink} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Correo</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@negocio.com"
              className={field}
            />
          </label>
          <button disabled={busy} className={`${btnPrimary} mt-1`}>
            {busy ? "Enviando..." : "Crear cuenta gratis"}
          </button>
          <p className="text-xs leading-relaxed text-zinc-500">
            Al continuar aceptas los{" "}
            <a href="/terminos" className="text-zinc-300 hover:underline">Términos</a> y la{" "}
            <a href="/privacidad" className="text-zinc-300 hover:underline">Política de privacidad</a>.
          </p>
        </form>
      )}

      {status.kind === "error" && <p className="text-sm text-red-400">{status.message}</p>}

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 text-xs text-zinc-600">
          <span className="h-px flex-1 bg-line" /> o <span className="h-px flex-1 bg-line" />
        </div>
        <DemoButton className={`${btnSecondary} w-full`} />
        <p className="text-center text-xs text-zinc-500">Sin correo ni contraseña. Dura 24 horas.</p>
      </div>
    </div>
  );
}
