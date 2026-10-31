"use client";

import { useActionState } from "react";
import { SecretField } from "@/components/secret-field";
import { Spinner } from "@/components/spinner";
import { btnPrimary } from "@/components/ui";
import { convertDemo } from "../actions";

export function ConvertForm() {
  const [state, action, pending] = useActionState(convertDemo, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Contraseña</span>
        <SecretField name="password" autoComplete="new-password" required minLength={8} maxLength={72} />
        <span className="text-xs text-muted">Usa al menos 8 caracteres.</span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Repítela</span>
        <SecretField name="confirm" autoComplete="new-password" required minLength={8} maxLength={72} />
      </label>
      <button disabled={pending} className={`${btnPrimary} mt-1`}>
        {pending ? (
          <>
            <Spinner /> Creando tu cuenta…
          </>
        ) : (
          "Crear mi cuenta y continuar"
        )}
      </button>
      {state?.error && (
        <p role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
