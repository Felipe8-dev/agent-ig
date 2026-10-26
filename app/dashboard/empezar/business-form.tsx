"use client";

import { useActionState, useRef } from "react";
import { EXAMPLES, Example, fill } from "@/components/examples";
import { Spinner } from "@/components/spinner";
import { btnPrimary, field } from "@/components/ui";
import { saveBusiness } from "../actions";

export function BusinessForm({ accountId, defaultContext }: { accountId: string; defaultContext: string }) {
  const [state, action, pending] = useActionState(saveBusiness, undefined);
  const ref = useRef<HTMLTextAreaElement>(null);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="account_id" value={accountId} />
      <textarea
        ref={ref}
        name="context"
        defaultValue={defaultContext}
        rows={10}
        required
        placeholder="Somos..., vendemos..., precios..., horario..., envíos..., formas de pago..."
        className={field}
      />
      <Example text={EXAMPLES.context} onUse={() => fill(ref.current, EXAMPLES.context, "\n\n")} />
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? (
            <>
              <Spinner /> Guardando…
            </>
          ) : (
            "Guardar y probar"
          )}
        </button>
        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
      </div>
    </form>
  );
}
