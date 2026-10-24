"use client";

import { useActionState, useRef, useState } from "react";
import { btnPrimary, card, field } from "@/components/ui";
import { PROVIDERS, type Provider } from "@/lib/providers";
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

const EXAMPLES = {
  context: `Somos Dulce Hogar, pastelería artesanal en Medellín (barrio Laureles, Cra 76 #33-10).
Horario: lunes a sábado 9:00–19:00, domingos 10:00–14:00.

Productos y precios:
- Torta de chocolate (8 porciones): $65.000
- Cheesecake de frutos rojos (8 porciones): $72.000
- Caja de 6 cupcakes: $38.000
- Tortas personalizadas: desde $90.000, se piden con 3 días de anticipación.

Envíos: domicilio en Medellín $8.000 (gratis en compras desde $120.000). No enviamos fuera del área metropolitana.
Pagos: transferencia Bancolombia, Nequi o efectivo contra entrega.

Preguntas frecuentes:
- ¿Tienen opciones sin azúcar? Sí, la torta de zanahoria sin azúcar ($70.000).
- ¿Puedo recoger en tienda? Sí, en el horario de atención.`,
  tone: "Cercano y alegre, tutea al cliente, usa 1 o 2 emojis por mensaje como máximo, respuestas cortas",
  rules: `- No ofrecer descuentos ni promociones que no estén escritas aquí.
- Para pedidos, pedir: producto, fecha de entrega, dirección y nombre. Luego decir que un asesor confirmará el pago.
- Si preguntan por tortas personalizadas, pedir que envíen una foto de referencia.
- Si el cliente tiene una queja o reclamo, disculparse y decir que una persona del equipo le escribirá pronto.
- No hablar de temas que no tengan que ver con el negocio.`,
};

function Example({ text, onUse }: { text: string; onUse: () => void }) {
  return (
    <details className="group text-sm">
      <summary className="w-fit cursor-pointer select-none text-lime/80 hover:text-lime">
        <span className="group-open:hidden">Ver ejemplo</span>
        <span className="hidden group-open:inline">Ocultar ejemplo</span>
      </summary>
      <div className="mt-2 rounded-xl border border-line bg-ink p-3.5">
        <pre className="whitespace-pre-wrap font-sans leading-relaxed text-zinc-300">{text}</pre>
        <button type="button" onClick={onUse} className="mt-3 text-xs font-semibold text-lime hover:underline">
          Usar este ejemplo
        </button>
      </div>
    </details>
  );
}

// Appends the example so whatever the user already wrote is kept.
function fill(el: HTMLInputElement | HTMLTextAreaElement | null, text: string, sep: string) {
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trim()}${sep}${text}` : text;
  el.focus();
}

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
