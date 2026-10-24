"use client";

import { useActionState, useRef, useState } from "react";
import { btnPrimary, card, field } from "@/components/ui";
import { PROVIDERS, type Provider } from "@/lib/providers";
import { EXAMPLES, Example, fill } from "@/components/examples";
import { REPLY_LENGTHS } from "@/lib/reply-length";
import { updateBot } from "../../actions";

type Bot = {
  id: string;
  name: string;
  context: string;
  tone: string;
  rules: string;
  reply_length: string;
  provider: string;
  model: string;
  has_api_key: boolean;
  active: boolean;
  ig_account_id: string | null;
};

export function BotForm({ bot, accounts }: { bot: Bot; accounts: { id: string; username: string }[] }) {
  const [state, action, pending] = useActionState(updateBot.bind(null, bot.id), undefined);
  const [provider, setProvider] = useState<Provider>(bot.provider as Provider);
  const config = PROVIDERS[provider];
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const toneRef = useRef<HTMLInputElement>(null);
  const rulesRef = useRef<HTMLTextAreaElement>(null);

  return (
    <form action={action} className="flex flex-col gap-6">
      <Section title="Personalidad" description="Lo que el bot sabe de tu negocio y cómo debe hablar.">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Nombre</span>
          <input name="name" defaultValue={bot.name} required className={field} />
        </label>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="context" className="text-sm font-medium">Sobre tu negocio</label>
          <span className="text-sm text-muted">
            Qué vendes, precios, horarios, ubicación, envíos, formas de pago y preguntas frecuentes. El bot solo
            responde con lo que escribas aquí (y en los documentos), así que mientras más completo, mejor.
          </span>
          <textarea
            id="context"
            ref={contextRef}
            name="context"
            defaultValue={bot.context}
            rows={8}
            placeholder="Somos..., estamos en..., horario..., precios..."
            className={field}
          />
          <Example text={EXAMPLES.context} onUse={() => fill(contextRef.current, EXAMPLES.context, "\n\n")} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="tone" className="text-sm font-medium">Tono</label>
          <span className="text-sm text-muted">Cómo quieres que suene: formal o cercano, si tutea, si usa emojis.</span>
          <input
            id="tone"
            ref={toneRef}
            name="tone"
            defaultValue={bot.tone}
            placeholder="Cercano, con emojis moderados, tutea al cliente"
            className={field}
          />
          <Example text={EXAMPLES.tone} onUse={() => fill(toneRef.current, EXAMPLES.tone, ". ")} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rules" className="text-sm font-medium">Reglas</label>
          <span className="text-sm text-muted">
            Qué debe hacer o evitar siempre: cómo tomar pedidos, cuándo pasar a una persona, temas prohibidos.
          </span>
          <textarea
            id="rules"
            ref={rulesRef}
            name="rules"
            defaultValue={bot.rules}
            rows={5}
            placeholder="No ofrecer descuentos. Para reservas, enviar al link de la bio."
            className={field}
          />
          <Example text={EXAMPLES.rules} onUse={() => fill(rulesRef.current, EXAMPLES.rules, "\n")} />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">Largo de las respuestas</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.entries(REPLY_LENGTHS).map(([id, r]) => (
              <label
                key={id}
                className="flex cursor-pointer flex-col gap-0.5 rounded-xl border border-line bg-ink px-3.5 py-2.5 transition hover:border-zinc-600 has-[:checked]:border-lime has-[:checked]:bg-lime/5"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="reply_length"
                    value={id}
                    defaultChecked={bot.reply_length === id}
                    className="accent-lime"
                  />
                  {r.label}
                </span>
                <span className="pl-5 text-xs text-muted">{r.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Modelo de IA" description="El cerebro del bot. Groq es gratis; los demás usan tu propia API key.">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Proveedor</span>
            <select
              name="provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value as Provider)}
              className={field}
            >
              {Object.entries(PROVIDERS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Modelo</span>
            <input
              key={provider}
              name="model"
              list={`models-${provider}`}
              defaultValue={provider === bot.provider ? bot.model : config.models[0]}
              className={`${field} font-mono`}
            />
            <datalist id={`models-${provider}`}>
              {config.models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">
            API key{" "}
            <span className="font-normal text-muted">
              {config.requiresKey ? "(requerida)" : "(opcional, usa la gratuita si la dejas vacía)"}
              {bot.has_api_key && " · ya tienes una guardada"}
            </span>
          </span>
          <input name="api_key" type="password" autoComplete="off" placeholder="sk-..." className={`${field} font-mono`} />
        </label>
        {bot.has_api_key && (
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="clear_api_key" className="accent-lime" /> Borrar la API key guardada
          </label>
        )}
      </Section>

      <Section title="Instagram" description="La cuenta cuyos DMs responderá este bot.">
        <select name="ig_account_id" defaultValue={bot.ig_account_id ?? ""} className={field}>
          <option value="">Sin cuenta</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              @{a.username}
            </option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-ink px-4 py-3">
          <span className="flex flex-col">
            <span className="text-sm font-medium">Responder DMs automáticamente</span>
            <span className="text-xs text-muted">Apágalo cuando quieras responder tú.</span>
          </span>
          <input type="checkbox" name="active" defaultChecked={bot.active} className="peer sr-only" />
          <span className="relative h-6 w-11 shrink-0 rounded-full bg-zinc-700 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-lime peer-checked:after:translate-x-5 peer-checked:after:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-lime/40" />
        </label>
      </Section>

      <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-2xl border border-line bg-panel/90 p-3 backdrop-blur">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Guardando..." : "Guardar cambios"}
        </button>
        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        {state?.ok && <p className="text-sm text-lime">Guardado ✓</p>}
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className={`${card} flex flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
