"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { approveWaitingBrowser } from "../actions";

export function ConfirmDevice({ options }: { options: string[] }) {
  const [result, setResult] = useState<"ok" | "failed" | null>(null);
  const [pending, start] = useTransition();

  if (result) {
    return (
      <div role="status" className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <span className={`grid size-14 place-items-center rounded-2xl ${result === "ok" ? "bg-lime/10 text-limetext" : "bg-red-950/40 text-red-400"}`}>
          <Icon name={result === "ok" ? "check" : "alert"} className="size-7" />
        </span>
        <h1 className="text-2xl font-semibold">{result === "ok" ? "Listo, ya puedes volver" : "Ese no era el número"}</h1>
        <p className="text-sm text-muted">
          {result === "ok"
            ? "Tu otro dispositivo entrará solo en unos segundos. También puedes seguir aquí."
            : "Por seguridad, no se abrió el otro dispositivo. Tu cuenta de prueba sigue disponible aquí."}
        </p>
        <Link href="/dashboard/bot/nuevo" className={btnPrimary}>
          Seguir en este dispositivo
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Tu correo está confirmado</h1>
        <p className="text-sm text-muted">¿Quieres abrir tu cuenta de prueba en el otro dispositivo? Elige el número que aparece allá.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {options.map((code) => (
          <button
            key={code}
            type="button"
            disabled={pending}
            onClick={() => start(async () => setResult((await approveWaitingBrowser(code)).ok ? "ok" : "failed"))}
            className="rounded-2xl border border-line bg-panel py-5 font-display text-3xl font-semibold tabular-nums transition hover:border-lime disabled:opacity-50"
          >
            {code}
          </button>
        ))}
      </div>
      <Link href="/dashboard/bot/nuevo" className={btnSecondary}>
        No, seguir aquí
      </Link>
      <p className="text-xs text-muted">Si no pediste esta prueba en otro dispositivo, elige seguir aquí.</p>
    </div>
  );
}
