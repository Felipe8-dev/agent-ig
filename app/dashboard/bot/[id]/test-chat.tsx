"use client";

import { useState } from "react";
import { btnPrimary, card, field } from "@/components/ui";

type Message = { role: "user" | "assistant"; content: string };

export function TestChat({ botId }: { botId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || pending) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);

    const res = await fetch("/api/chat/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ botId, messages: next.slice(-30) }),
    });
    const data = await res.json().catch(() => ({ error: "Respuesta inválida" }));
    setPending(false);
    if (!res.ok) return setError(data.error ?? "Error");
    setMessages([...next, { role: "assistant", content: data.reply }]);
  }

  return (
    <section className={`${card} flex flex-col overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex flex-col">
          <h2 className="font-semibold">Probar bot</h2>
          <p className="text-xs text-muted">Guarda los cambios y escribe como si fueras un cliente.</p>
        </div>
        {messages.length > 0 && (
          <button onClick={() => setMessages([])} className="text-xs text-muted hover:text-lime">
            Reiniciar
          </button>
        )}
      </div>
      <div className="flex h-96 flex-col gap-2 overflow-y-auto p-4">
        {messages.length === 0 && !pending && (
          <p className="m-auto max-w-56 text-center text-sm text-zinc-600">
            Escribe un mensaje para ver cómo respondería tu bot.
          </p>
        )}
        {messages.map((m, i) => (
          <p
            key={i}
            className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
              m.role === "user" ? "self-start rounded-bl-md bg-raised text-zinc-200" : "self-end rounded-br-md bg-lime text-ink"
            }`}
          >
            {m.content}
          </p>
        ))}
        {pending && <p className="self-end text-sm text-muted">Escribiendo...</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hola, ¿qué horario tienen?"
          className={`${field} min-w-0 flex-1`}
        />
        <button disabled={pending} className={btnPrimary}>
          Enviar
        </button>
      </form>
    </section>
  );
}
