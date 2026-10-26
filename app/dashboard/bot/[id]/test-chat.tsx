"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

type Message = { role: "user" | "assistant"; content: string };

const STARTERS = ["Hola, ¿qué horario tienen?", "¿Cuánto cuesta?", "¿Hacen envíos?"];

// A phone showing a DM thread. The bot is the contact on the other end; you play the customer, and the
// thread says so: every run of bubbles is labelled with who is speaking.
export type Draft = {
  name?: string;
  context?: string;
  tone?: string;
  rules?: string;
  replyLength?: string;
  provider?: string;
  model?: string;
  apiKey?: string;
  documents?: { filename: string; text: string }[];
};

// `getDraft` reads what is on the form right now, so the phone tests the bot as it is being written, saved or not.
// With no `botId` (a bot still being created) only the draft is used.
export function TestChat({
  botId,
  botName = "Tu bot",
  getDraft,
  blocked,
}: {
  botId?: string;
  botName?: string;
  getDraft?: () => Draft | null;
  /** What is still missing before the bot can be tried. While there is something, the phone explains it instead. */
  blocked?: string[];
}) {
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
    if (!text || pending || locked) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setPending(true);
    setError(null);

    try {
      const res = await fetch("/api/chat/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId, draft: getDraft?.() ?? undefined, messages: next.slice(-30) }),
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
  const locked = (blocked?.length ?? 0) > 0;
  const initial = botName.replace(/^@/, "").slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto flex w-full max-w-[390px] flex-col gap-4">
      <div className="relative mx-2">
        {/* side hardware: action button, volume up/down on the left, power on the right */}
        <span className="absolute -left-[3px] top-[104px] h-8 w-[3px] rounded-l bg-[#52525b]" aria-hidden />
        <span className="absolute -left-[3px] top-[160px] h-14 w-[3px] rounded-l bg-[#52525b]" aria-hidden />
        <span className="absolute -left-[3px] top-[228px] h-14 w-[3px] rounded-l bg-[#52525b]" aria-hidden />
        <span className="absolute -right-[3px] top-[190px] h-20 w-[3px] rounded-r bg-[#52525b]" aria-hidden />

        {/* titanium frame, then the black bezel, then the screen */}
        <div className="rounded-[3.4rem] bg-gradient-to-b from-[#52525b] to-[#3f3f46] p-[3px] shadow-2xl shadow-black/60">
          <div className="rounded-[3.3rem] bg-black p-[11px]">
            <div className="relative flex h-[720px] flex-col overflow-hidden rounded-[2.7rem] bg-ink">
              {/* dynamic island */}
              <span className="absolute left-1/2 top-[11px] z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" aria-hidden />

              {/* status bar */}
              <div className="flex h-12 shrink-0 items-center justify-between px-7 pt-2 text-[13px] font-semibold tabular-nums" aria-hidden>
                <span>9:41</span>
                <span className="flex items-center gap-1.5">
                  <svg viewBox="0 0 18 12" className="h-3 w-[18px]" fill="currentColor">
                    <rect x="0" y="8" width="3" height="4" rx="1" />
                    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                    <rect x="10" y="3" width="3" height="9" rx="1" />
                    <rect x="15" y="0" width="3" height="12" rx="1" />
                  </svg>
                  <svg viewBox="0 0 16 12" className="h-3 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M1 4.2a10 10 0 0 1 14 0M3.5 6.9a6.4 6.4 0 0 1 9 0" />
                    <circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                  <svg viewBox="0 0 27 13" className="h-3 w-[27px]" fill="none">
                    <rect x="0.5" y="0.5" width="22" height="12" rx="3.5" stroke="currentColor" opacity=".45" />
                    <rect x="2" y="2" width="19" height="9" rx="2.2" fill="currentColor" />
                    <rect x="24" y="4.2" width="2" height="4.6" rx="1" fill="currentColor" opacity=".45" />
                  </svg>
                </span>
              </div>

              <header className="flex items-center gap-2.5 border-b border-line px-4 pb-3">
                <Icon name="arrowLeft" className="size-5 text-zinc-400" />
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime text-base font-semibold text-onlime">
                  {initial}
                </span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-[15px] font-semibold">{botName}</span>
                  <span className="text-xs text-muted">Bot · vista de prueba</span>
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
                <div className="flex items-center gap-4 border-b border-line px-4 py-2 text-xs text-muted" aria-hidden>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-lime" /> Bot
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-zinc-400" /> Tú, cliente de prueba
                  </span>
                </div>
              )}

            <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-3" aria-live="polite">
              {!started && !pending && locked && (
                <div className="m-auto flex flex-col items-center gap-4 px-2 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-raised text-muted">
                    <Icon name="settings" className="size-6" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">Aún no hay nada que probar</p>
                    <p className="text-xs leading-relaxed text-muted">
                      El bot responde con lo que configures. Completa esto y podrás hablar con él aquí:
                    </p>
                  </div>
                  <ul className="flex w-full flex-col gap-1.5 text-left">
                    {blocked?.map((b) => (
                      <li key={b} className="flex items-start gap-2 rounded-xl bg-raised px-3 py-2 text-xs text-zinc-200">
                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-lime" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!started && !pending && !locked && (
                <div className="m-auto flex flex-col items-center gap-4 px-2 text-center">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">Escribe como si fueras un cliente</p>
                    <p className="text-xs leading-relaxed text-muted">
                      <span className="text-limetext">{botName}</span> responderá con lo que sabe de tu negocio. Tú harás de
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
                      <span className="mb-1 px-1 text-[11px] text-muted">
                        {mine ? `Bot · ${botName}` : "Tú · cliente de prueba"}
                      </span>
                    )}
                    <p
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-snug ${
                        mine ? "rounded-br-md bg-lime text-onlime" : "rounded-bl-md bg-raised text-zinc-100"
                      }`}
                    >
                      {m.content}
                    </p>
                  </div>
                );
              })}

              {pending && (
                <div className="mt-2 flex flex-col items-end" role="status" aria-label="El bot está escribiendo">
                  <span className="mb-1 px-1 text-[11px] text-muted">Bot · {botName}</span>
                  <span className="flex gap-1 rounded-2xl rounded-br-md bg-lime/90 px-3.5 py-3">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="size-1.5 animate-pulse rounded-full bg-onlime/70"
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
              className="flex items-center gap-2 border-t border-line px-3 pb-2 pt-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={2000}
                disabled={locked}
                aria-label="Mensaje del cliente de prueba"
                placeholder={locked ? "Configura el bot para probarlo" : "Escribe como cliente…"}
                className="h-10 min-w-0 flex-1 rounded-full border border-line bg-panel px-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-limetext/70"
              />
              <button
                disabled={pending || locked || !input.trim()}
                aria-label="Enviar"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-lime text-onlime transition hover:bg-lime-dim disabled:cursor-not-allowed disabled:bg-raised disabled:text-zinc-500"
              >
                <Icon name="arrowRight" className="size-4 -rotate-90" />
              </button>
            </form>

              {/* home indicator */}
              <div className="flex h-6 shrink-0 items-start justify-center" aria-hidden>
                <span className="h-1 w-32 rounded-full bg-zinc-300" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted">Prueba con lo que hay en el formulario, aunque aún no lo guardes. Nada se envía a Instagram.</p>
    </div>
  );
}
