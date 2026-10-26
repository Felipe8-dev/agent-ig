"use client";

import { useActionState } from "react";
import { Icon } from "@/components/icons";
import { SecretField } from "@/components/secret-field";
import { Spinner } from "@/components/spinner";
import { btnPrimary } from "@/components/ui";
import { setPassword } from "../actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(setPassword, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Nueva contraseña</span>
        <SecretField name="password" autoComplete="new-password" required minLength={8} maxLength={72} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Repítela</span>
        <SecretField name="confirm" autoComplete="new-password" required minLength={8} maxLength={72} />
      </label>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button disabled={pending} className={btnPrimary}>
          {pending ? (
            <>
              <Spinner /> Guardando…
            </>
          ) : (
            "Guardar contraseña"
          )}
        </button>
        <div aria-live="polite" className="text-sm">
          {state?.error && <p className="text-red-400">{state.error}</p>}
          {state?.ok && (
            <p className="flex items-center gap-1.5 text-limetext">
              <Icon name="check" className="size-4" /> Contraseña guardada
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
