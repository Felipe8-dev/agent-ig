"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

type Message = { role: "user" | "assistant"; content: string };

const STARTERS = ["Hola, ¿qué horario tienen?", "¿Cuánto cuesta?", "¿Hacen envíos?"];

// A phone showing a DM thread. The bot is the contact on the other end; you play the customer, and the
// thread says so: every run of bubbles is labelled with who is speaking.
export function TestChat({ botId, botName = "Tu bot" }: { botId: string; botName?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    text = text.trim();
    if (!text || pending) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);

    try {
      const res = await fetch("/api/chat/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId, messages: next.slice(-30) }),
      });
      const data = await res.json().catch(() => ({ error: "Respuesta inválida" }));
      if (!res.ok) setError(data.error ?? "Error");
      else setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch {
      setError("No se pudo conectar. Revisa tu internet e intenta de nuevo.");
    } finally {
      setPending(false);
    }
  }

  const started = messages.length > 0;
  const initial = botName.replace(/^@/, "").slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto flex w-full max-w-[320px] flex-col gap-4">
      <div className="rounded-[2.75rem] bg-zinc-800 p-[3px] shadow-xl shadow-black/40">
        <div className="rounded-[2.65rem] bg-black p-2.5">
          <div className="relative flex h-[560px] flex-col overflow-hidden rounded-[2.1rem] bg-ink">
            {/* camera island */}
            <span className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-black" aria-hidden />

            <header className="flex items-center gap-2.5 border-b border-line px-3.5 pb-3 pt-9">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-sm font-semibold text-ink">
                {initial}
              </span>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-sm font-semibold">{botName}</span>
                <span className="text-[11px] text-muted">Bot · vista de prueba</span>
              </span>
              {started && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
                  aria-label="Reiniciar la prueba"
                  title="Reiniciar la prueba"
                >
                  <Icon name="x" className="size-4" />
                </button>
              )}
            </header>

            {started && (
              <div className="flex items-center gap-3 border-b border-line px-3.5 py-2 text-[11px] text-muted" aria-hidden>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-lime" /> Bot
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-zinc-400" /> Tú, cliente de prueba
                </span>
              </div>
            )}

            <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3" aria-live="polite">
              {!started && !pending && (
                <div className="m-auto flex flex-col items-center gap-4 px-2 text-center">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">Escribe como si fueras un cliente</p>
                    <p className="text-xs leading-relaxed text-muted">
                      <span className="text-lime">{botName}</span> responderá con lo que sabe de tu negocio. Tú harás de
                      cliente de prueba.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => send(s)}
                        className="rounded-full bg-raised px-3 py-1.5 text-xs text-zinc-200 transition hover:bg-line"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => {
                const mine = m.role === "assistant";
                const first = messages[i - 1]?.role !== m.role;
                return (
                  <div key={i} className={`flex flex-col ${mine ? "items-end" : "items-start"} ${first && i > 0 ? "mt-2" : ""}`}>
                    {first && (
                      <span className="mb-1 px-1 text-[10px] text-muted">
                        {mine ? `Bot · ${botName}` : "Tú · cliente de prueba"}
                      </span>
                    )}
                    <p
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                        mine ? "rounded-br-md bg-lime text-ink" : "rounded-bl-md bg-raised text-zinc-100"
                      }`}
                    >
                      {m.content}
                    </p>
                  </div>
                );
              })}

              {pending && (
                <div className="mt-2 flex flex-col items-end" role="status" aria-label="El bot está escribiendo">
                  <span className="mb-1 px-1 text-[10px] text-muted">Bot · {botName}</span>
                  <span className="flex gap-1 rounded-2xl rounded-br-md bg-lime/90 px-3.5 py-3">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="size-1.5 animate-pulse rounded-full bg-ink/70"
                        style={{ animationDelay: `${d * 120}ms` }}
                      />
                    ))}
                  </span>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs text-red-400">
                  <Icon name="alert" className="mt-px size-3.5" />
                  {error}
                </p>
              )}
              <div ref={end} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t border-line p-2.5"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={2000}
                aria-label="Mensaje del cliente de prueba"
                placeholder="Escribe como cliente…"
                className="h-9 min-w-0 flex-1 rounded-full border border-line bg-panel px-3.5 text-[13px] text-white outline-none transition placeholder:text-zinc-500 focus:border-lime/70"
              />
              <button
                disabled={pending || !input.trim()}
                aria-label="Enviar"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-ink transition hover:bg-lime-dim disabled:cursor-not-allowed disabled:bg-raised disabled:text-zinc-500"
              >
                <Icon name="arrowRight" className="size-4 -rotate-90" />
              </button>
            </form>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted">La prueba usa lo último que guardaste. Nada se envía a Instagram.</p>
    </div>
  );
}
