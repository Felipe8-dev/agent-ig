"use client";

import { useActionState, useRef } from "react";
import { Icon } from "@/components/icons";
import { type ActionState, sendOwnerMessage } from "../actions";

// The composer under a chat. It stays disabled, with the reason, once Instagram's 24-hour window has closed.
export function ReplyBox({
  conversationId,
  deadline,
  paused,
}: {
  conversationId: string;
  deadline: string | null;
  paused: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (_prev: ActionState, data: FormData) => {
    const result = await sendOwnerMessage(conversationId, undefined, data);
    if (result?.ok) form.current?.reset();
    return result;
  }, undefined);

  if (!deadline) {
    return (
      <div className="flex items-start gap-2.5 border-t border-line px-4 py-3.5 text-sm text-muted">
        <Icon name="clock" className="mt-0.5 size-4" />
        <p>
          Pasaron más de 24 horas desde el último mensaje del cliente, así que Instagram ya no permite responderle desde
          aquí. Podrás volver a escribirle cuando él te envíe otro mensaje.
        </p>
      </div>
    );
  }

  return (
    <form ref={form} action={action} className="flex flex-col gap-2 border-t border-line px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          name="text"
          rows={1}
          required
          maxLength={1000}
          readOnly={pending}
          aria-label="Responder al cliente"
          placeholder="Responder desde aquí…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              form.current?.requestSubmit();
            }
          }}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-line bg-panel px-3.5 py-2.5 text-sm text-white outline-none transition [field-sizing:content] placeholder:text-zinc-500 focus:border-lime/70 focus:ring-2 focus:ring-lime/20"
        />
        <button
          disabled={pending}
          aria-label="Enviar respuesta"
          className="grid size-10 shrink-0 place-items-center rounded-lg bg-lime text-onlime transition hover:bg-lime-dim disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Icon name="arrowRight" className="size-4 -rotate-90" />
        </button>
      </div>
      <p aria-live="polite" className={`text-xs ${state?.error ? "text-red-400" : "text-muted"}`}>
        {state?.error ??
          (paused
            ? "El bot está en pausa en este chat. Lo que envíes se ve igual en tu app de Instagram."
            : "Al responder, el bot se pausa 12 horas en este chat. Se ve igual en tu app de Instagram.")}
      </p>
    </form>
  );
}
