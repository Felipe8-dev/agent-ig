"use client";

import { useActionState, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { type ActionState, sendOwnerMessage } from "../actions";

// The composer under a chat. It stays disabled, with the reason, once Instagram's 24-hour window has closed.
// Sending is optimistic: the text leaves the box and shows as a pending bubble at once; if Instagram refuses it,
// it comes back into the box with the reason.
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
  const box = useRef<HTMLTextAreaElement>(null);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const [state, action, pending] = useActionState(async (_prev: ActionState, data: FormData) => {
    const text = String(data.get("text") ?? "").trim();
    if (!text) return undefined;
    setOutgoing(text);
    form.current?.reset();
    const result = await sendOwnerMessage(conversationId, undefined, data);
    setOutgoing(null);
    if (!result?.ok && box.current) {
      box.current.value = text;
      box.current.focus();
    }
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
      {outgoing && (
        <div className="flex max-w-[80%] flex-col gap-1 self-end rounded-2xl rounded-br-md border border-limetext/40 px-3.5 py-2 text-sm opacity-70">
          <span className="whitespace-pre-wrap">{outgoing}</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] opacity-70">
            <Spinner className="size-3" /> Tú · enviando…
          </span>
        </div>
      )}
      <div className="flex items-end gap-2">
        <textarea
          ref={box}
          name="text"
          rows={1}
          required
          maxLength={1000}
          aria-label="Responder al cliente"
          placeholder="Responder desde aquí…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!pending) form.current?.requestSubmit();
            }
          }}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-line bg-panel px-3.5 py-2.5 text-sm text-white outline-none transition [field-sizing:content] placeholder:text-zinc-500 focus:border-limetext/70 focus:ring-2 focus:ring-limetext/20"
        />
        <button
          disabled={pending}
          aria-label="Enviar respuesta"
          className="grid size-10 shrink-0 place-items-center rounded-lg bg-lime text-onlime transition hover:bg-lime-dim disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? <Spinner /> : <Icon name="arrowRight" className="size-4 -rotate-90" />}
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
