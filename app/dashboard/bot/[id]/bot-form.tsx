"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dropdown } from "@/components/dropdown";
import { Icon, type IconName } from "@/components/icons";
import { LongField } from "@/components/long-field";
import { SecretField } from "@/components/secret-field";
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
  const [confirming, setConfirming] = useState(false);
  const config = PROVIDERS[provider];
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const toneRef = useRef<HTMLInputElement>(null);
  const rulesRef = useRef<HTMLTextAreaElement>(null);

  // The action redirects to the bots list, where a toast confirms the deletion.
  function remove() {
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
              tab === t.id ? "border-lime font-medium text-white" : "border-transparent text-muted hover:text-white"
            }`}
          >
            <Icon name={t.icon} className="size-4" />
            {t.label}
          </button>
        ))}
      </div>

      <form action={action} className="flex flex-col gap-10">
        <div {...panel("training")} className="flex flex-col gap-12">
          <Group title="Qué sabe" description="Todo lo que el bot puede usar para responder. No inventa nada fuera de esto.">
            <Field label="Nombre del bot" htmlFor="name">
              <input id="name" name="name" defaultValue={bot.name} required className={field} />
            </Field>

            <Field
              label="Sobre tu negocio"
              htmlFor="context"
              hint="Qué vendes, precios, horarios, ubicación, envíos, formas de pago y preguntas frecuentes."
            >
              <LongField
                id="context"
                name="context"
                inputRef={contextRef}
                defaultValue={bot.context}
                rows={8}
                maxLength={20000}
                placeholder="Somos..., estamos en..., horario..., precios..."
              />
              <Example text={EXAMPLES.context} onUse={() => fill(contextRef.current, EXAMPLES.context, "\n\n")} />
            </Field>

            <Field label="Documentos" hint="Catálogos, listas de precios o políticas. El bot los lee y los usa como fuente al responder.">
              <DocumentsPanel botId={bot.id} documents={documents} />
            </Field>
          </Group>

          <Group title="Cómo responde" description="La voz del bot y los límites que debe respetar.">
            <Field label="Tono" htmlFor="tone" hint="Formal o cercano, si tutea, si usa emojis.">
              <input
                id="tone"
                ref={toneRef}
                name="tone"
                defaultValue={bot.tone}
                maxLength={2000}
                placeholder="Cercano, con emojis moderados, tutea al cliente"
                className={field}
              />
              <Example text={EXAMPLES.tone} onUse={() => fill(toneRef.current, EXAMPLES.tone, ". ")} />
            </Field>

            <Field
              label="Reglas"
              htmlFor="rules"
              hint="Qué debe hacer o evitar siempre: cómo tomar pedidos, cuándo pasar a una persona, temas prohibidos."
            >
              <LongField
                id="rules"
                name="rules"
                inputRef={rulesRef}
                defaultValue={bot.rules}
                rows={5}
                maxLength={5000}
                placeholder="No ofrecer descuentos. Para reservas, enviar al link de la bio."
              />
              <Example text={EXAMPLES.rules} onUse={() => fill(rulesRef.current, EXAMPLES.rules, "\n")} />
            </Field>

            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-medium">Largo de las respuestas</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(REPLY_LENGTHS).map(([id, r]) => (
                  <label
                    key={id}
                    className="group relative flex cursor-pointer flex-col gap-1 rounded-xl border border-line bg-panel p-4 transition hover:border-zinc-600 has-[:checked]:border-limetext has-[:checked]:bg-raised has-[:checked]:ring-4 has-[:checked]:ring-limetext/10 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-limetext/20"
                  >
                    <input
                      type="radio"
                      name="reply_length"
                      value={id}
                      defaultChecked={bot.reply_length === id}
                      className="peer sr-only"
                    />
                    <span className="flex items-center justify-between gap-2 text-sm font-medium">
                      {r.label}
                      <span className="grid size-5 place-items-center rounded-full border border-zinc-600 text-onlime transition group-has-[:checked]:border-lime group-has-[:checked]:bg-lime">
                        <Icon name="check" className="size-3 opacity-0 transition group-has-[:checked]:opacity-100" />
                      </span>
                    </span>
                    <span className="text-xs text-muted">{r.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Group>
        </div>

        <div {...panel("model")} className="flex flex-col gap-12">
          <Group title="Modelo de IA" description="El cerebro del bot. Groq es gratis; los demás usan tu propia API key.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Proveedor" htmlFor="provider">
                <Dropdown
                  id="provider"
                  name="provider"
                  label="Proveedor"
                  value={provider}
                  onChange={(v) => setProvider(v as Provider)}
                  options={Object.entries(PROVIDERS).map(([id, p]) => ({
                    value: id,
                    label: p.label,
                    hint: p.requiresKey ? "Usa tu propia API key" : "Gratis, sin API key",
                  }))}
                />
              </Field>
              <Field label="Modelo" htmlFor="model">
                <input
                  id="model"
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
              </Field>
            </div>
            <Field
              label="API key"
              hint={`${config.requiresKey ? "Requerida." : "Opcional: si la dejas vacía usa la gratuita."}${
                bot.has_api_key ? " Ya tienes una guardada; escribe otra solo si quieres reemplazarla." : ""
              }`}
            >
              <SecretField name="api_key" placeholder="sk-..." />
            </Field>
            {bot.has_api_key && (
              <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-muted">
                <input type="checkbox" name="clear_api_key" className="size-4 accent-lime" /> Borrar la API key guardada
              </label>
            )}
          </Group>
        </div>

        <div {...panel("channel")} className="flex flex-col gap-12">
          <Group title="Instagram" description="La cuenta cuyos DMs responderá este bot. Las cuentas se conectan en Mi cuenta.">
            <Field label="Cuenta" htmlFor="ig_account_id">
              <Dropdown
                id="ig_account_id"
                name="ig_account_id"
                label="Cuenta de Instagram"
                defaultValue={bot.ig_account_id ?? ""}
                options={[
                  { value: "", label: "Sin cuenta", hint: "El bot no responderá hasta que elijas una" },
                  ...accounts.map((a) => ({
                    value: a.id,
                    label: `@${a.username}`,
                    hint: "Cuenta de Instagram conectada",
                    leading: (
                      <span className="ig-bg grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase text-[#fff]">
                        {a.username.slice(0, 1)}
                      </span>
                    ),
                  })),
                ]}
              />
            </Field>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-panel p-4 ring-1 ring-line transition hover:ring-zinc-600">
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">Responder DMs automáticamente</span>
                <span className="text-sm text-muted">Apágalo cuando quieras responder tú.</span>
              </span>
              <input type="checkbox" name="active" defaultChecked={bot.active} className="peer sr-only" />
              <span className="relative h-7 w-12 shrink-0 rounded-full bg-zinc-700 transition after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-lime peer-checked:after:translate-x-5 peer-checked:after:bg-onlime peer-focus-visible:ring-4 peer-focus-visible:ring-limetext/25" />
            </label>
          </Group>

          <Group title="Eliminar bot" description="Borra el bot, sus documentos y sus conversaciones. No se puede deshacer.">
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-red-900 px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-950/60"
            >
              <Icon name="trash" className="size-4" /> Eliminar bot
            </button>
            <ConfirmDialog
              open={confirming}
              pending={deleting}
              title="¿Eliminar este bot?"
              description={
                <>
                  Se borrarán <strong className="font-medium text-white">{bot.name}</strong>, sus documentos y todas sus
                  conversaciones. Esta acción no se puede deshacer.
                </>
              }
              confirmLabel="Sí, eliminar bot"
              onConfirm={remove}
              onCancel={() => setConfirming(false)}
            />
          </Group>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button disabled={pending} className={`${btnPrimary} min-w-40`}>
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

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {hint && <span className="text-[13px] leading-relaxed text-muted">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
