"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { btnPrimary, field } from "@/components/ui";
import { PROVIDERS, type Provider } from "@/lib/providers";
import { EXAMPLES, Example, fill } from "@/components/examples";
import { REPLY_LENGTHS } from "@/lib/reply-length";
import { deleteBot, updateBot } from "../../actions";
import { DocumentsPanel } from "./documents-panel";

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

const TABS: { id: string; label: string; icon: IconName }[] = [
  { id: "training", label: "Entrenamiento", icon: "brain" },
  { id: "model", label: "Modelo de IA", icon: "chip" },
  { id: "channel", label: "Canal", icon: "plug" },
];

export function BotForm({
  bot,
  accounts,
  documents,
}: {
  bot: Bot;
  accounts: { id: string; username: string }[];
  documents: { id: string; filename: string; created_at: string }[];
}) {
  const [state, action, pending] = useActionState(updateBot.bind(null, bot.id), undefined);
  const [tab, setTab] = useState("training");
  const [provider, setProvider] = useState<Provider>(bot.provider as Provider);
  const [deleting, startDelete] = useTransition();
  const config = PROVIDERS[provider];
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const toneRef = useRef<HTMLInputElement>(null);
  const rulesRef = useRef<HTMLTextAreaElement>(null);

  function remove() {
    if (!window.confirm(`¿Eliminar "${bot.name}", sus documentos y sus conversaciones? No se puede deshacer.`)) return;
    startDelete(() => deleteBot(bot.id));
  }

  // Every panel stays mounted (just hidden) so one Save covers all three tabs.
  const panel = (id: string) => ({
    id: `panel-${id}`,
    role: "tabpanel" as const,
    "aria-labelledby": `tab-${id}`,
    hidden: tab !== id,
  });

  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label="Secciones del bot" className="flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm transition ${
              tab === t.id
                ? "border-lime font-medium text-white"
                : "border-transparent text-muted hover:text-white"
            }`}
          >
            <Icon name={t.icon} className="size-4" />
            {t.label}
          </button>
        ))}
      </div>

      <form action={action} className="flex flex-col gap-10">
        <div {...panel("training")} className="flex flex-col gap-10">
          <Group title="Qué sabe" description="Todo lo que el bot puede usar para responder. No inventa nada fuera de esto.">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Nombre del bot</span>
              <input name="name" defaultValue={bot.name} required className={field} />
            </label>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="context" className="text-sm font-medium">
                Sobre tu negocio
              </label>
              <span className="text-sm text-muted">
                Qué vendes, precios, horarios, ubicación, envíos, formas de pago y preguntas frecuentes.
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
              <span className="text-sm font-medium">Documentos</span>
              <span className="text-sm text-muted">
                Catálogos, listas de precios o políticas. El bot los lee y los usa como fuente al responder.
              </span>
              <DocumentsPanel botId={bot.id} documents={documents} />
            </div>
          </Group>

          <Group title="Cómo responde" description="La voz del bot y los límites que debe respetar.">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="tone" className="text-sm font-medium">
                Tono
              </label>
              <span className="text-sm text-muted">Formal o cercano, si tutea, si usa emojis.</span>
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
              <label htmlFor="rules" className="text-sm font-medium">
                Reglas
              </label>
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
                    className="flex cursor-pointer flex-col gap-0.5 rounded-lg border border-line bg-panel px-3.5 py-2.5 transition hover:border-zinc-600 has-[:checked]:border-limetext/70 has-[:checked]:bg-raised has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-limetext/30"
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
          </Group>
        </div>

        <div {...panel("model")} className="flex flex-col gap-10">
          <Group title="Modelo de IA" description="El cerebro del bot. Groq es gratis; los demás usan tu propia API key.">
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
          </Group>
        </div>

        <div {...panel("channel")} className="flex flex-col gap-10">
          <Group title="Instagram" description="La cuenta cuyos DMs responderá este bot. Las cuentas se conectan en Mi cuenta.">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Cuenta</span>
              <select name="ig_account_id" defaultValue={bot.ig_account_id ?? ""} className={field}>
                <option value="">Sin cuenta</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    @{a.username}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-4 border-y border-line py-4">
              <span className="flex flex-col">
                <span className="text-sm font-medium">Responder DMs automáticamente</span>
                <span className="text-sm text-muted">Apágalo cuando quieras responder tú.</span>
              </span>
              <input type="checkbox" name="active" defaultChecked={bot.active} className="peer sr-only" />
              <span className="relative h-6 w-11 shrink-0 rounded-full bg-zinc-700 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-lime peer-checked:after:translate-x-5 peer-checked:after:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-limetext/40" />
            </label>
          </Group>

          <Group title="Eliminar bot" description="Borra el bot, sus documentos y sus conversaciones. No se puede deshacer.">
            <button
              type="button"
              onClick={remove}
              disabled={deleting}
              className="w-fit rounded-lg border border-red-900 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-950/60 disabled:opacity-60"
            >
              {deleting ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner /> Eliminando…
                </span>
              ) : (
                "Eliminar bot"
              )}
            </button>
          </Group>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6">
          <button disabled={pending} className={btnPrimary}>
            {pending ? (
              <>
                <Spinner /> Guardando…
              </>
            ) : (
              "Guardar cambios"
            )}
          </button>
          <div aria-live="polite" className="text-sm">
            {state?.error && <p className="text-red-400">{state.error}</p>}
            {state?.ok && (
              <p className="flex items-center gap-1.5 text-limetext">
                <Icon name="check" className="size-4" /> Cambios guardados
              </p>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
