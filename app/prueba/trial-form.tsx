"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Spinner } from "@/components/spinner";
import { btnPrimary, btnSecondary, field } from "@/components/ui";
import { startTrial } from "./actions";

const POLL_MS = 3000;
const POLL_FOR_MS = 15 * 60 * 1000;

// Enters on its own once the email is confirmed, here or on another device.
function WaitForConfirmation({ code }: { code?: string }) {
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - started > POLL_FOR_MS) {
        clearInterval(timer);
        return setGaveUp(true);
      }
      if (document.hidden) return;
      const res = await fetch("/api/prueba/estado", { cache: "no-store" }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (data?.status === "ready") {
        clearInterval(timer);
        window.location.replace("/dashboard/bot/nuevo");
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mt-2 flex w-full flex-col items-center gap-3 rounded-2xl border border-line bg-panel p-5">
      <p className="text-sm text-muted">Si lo abres en otro dispositivo, elige este número:</p>
      <p className="font-display text-5xl font-semibold tabular-nums text-limetext">{code}</p>
      <p role="status" className="flex items-center gap-2 text-sm text-muted">
        {gaveUp ? (
          "Si ya confirmaste, recarga esta página."
        ) : (
          <>
            <Spinner className="size-4" /> Esta página entrará sola al confirmar.
          </>
        )}
      </p>
    </div>
  );
}

export function TrialForm() {
  const expired = useSearchParams().has("vencida");
  const [state, action, pending] = useActionState(startTrial, undefined);

  if (state?.sentTo) {
    return (
      <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-lime/10 text-limetext">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </span>
        <h1 className="text-2xl font-semibold">Confirma tu correo</h1>
        <p className="text-sm text-muted">
          Enviamos un enlace a <span className="text-white">{state.sentTo}</span>. Ábrelo aquí o en tu celular para
          confirmar que el correo es tuyo. Si no lo ves, revisa la carpeta de spam.
        </p>
        <WaitForConfirmation code={state.matchCode} />
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="w-fit rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-300">
          Cuenta temporal de prueba
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Prueba AgentIG por 48 horas</h1>
        <p className="text-sm text-muted">Solo necesitas tu correo. Esto no crea tu cuenta definitiva.</p>
      </div>

      {expired && (
        <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-sm text-amber-200">
          Tu prueba terminó y tu cuenta temporal se eliminará. Para seguir usando AgentIG,{" "}
          <Link href="/login?modo=registro" className="font-medium underline">crea tu cuenta</Link>.
        </p>
      )}

      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Tu correo</span>
          <input type="email" name="email" required autoComplete="email" placeholder="tu@negocio.com" className={field} />
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3.5 text-sm">
          <input type="checkbox" name="accepted" required className="mt-0.5 size-4 shrink-0 accent-lime" />
          <span className="text-zinc-300">
            Entiendo que es una cuenta temporal:{" "}
            <strong className="text-white">a las 48 horas pierdo el acceso y se elimina con todo lo que configure</strong>.
          </span>
        </label>

        <button disabled={pending} className={btnPrimary}>
          {pending ? "Enviando..." : "Enviarme el enlace de confirmación"}
        </button>

        {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
        {state?.alreadyUsed && (
          <Link href="/login?modo=registro" className={btnSecondary}>Crear mi cuenta</Link>
        )}

        <p className="text-xs leading-relaxed text-zinc-500">
          Al continuar aceptas los <a href="/terminos" className="text-zinc-300 hover:underline">Términos</a> y la{" "}
          <a href="/privacidad" className="text-zinc-300 hover:underline">Política de privacidad</a>.
        </p>
      </form>

      <p className="border-t border-line pt-5 text-sm text-muted">
        ¿Ya quieres tu cuenta definitiva?{" "}
        <Link href="/login?modo=registro" className="text-limetext hover:underline">Crear cuenta</Link> ·{" "}
        <Link href="/login" className="text-limetext hover:underline">Iniciar sesión</Link>
      </p>
    </div>
  );
}
