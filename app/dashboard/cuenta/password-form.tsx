"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { btnPrimary, field } from "@/components/ui";
import { setPassword } from "../actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(setPassword, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Nueva contraseña</span>
          <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Repítela</span>
          <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={field} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? (
            <>
              <Spinner /> Guardando…
            </>
          ) : (
            "Guardar contraseña"
          )}
        </button>
        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        {state?.ok && <p className="text-sm text-limetext">Contraseña guardada.</p>}
      </div>
    </form>
  );
}
