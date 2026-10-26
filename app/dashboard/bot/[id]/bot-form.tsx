"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Dropdown } from "@/components/dropdown";
import { Icon, type IconName } from "@/components/icons";
import { LongField } from "@/components/long-field";
import { SecretField } from "@/components/secret-field";
import { Spinner } from "@/components/spinner";
import { btnPrimary, btnSecondary, field } from "@/components/ui";
import { collectMissing, type BotField, type BotStep } from "@/lib/bot-validation";
import { PROVIDERS, type Provider } from "@/lib/providers";
import { EXAMPLES, Example, fill } from "@/components/examples";
import { REPLY_LENGTHS } from "@/lib/reply-length";
import { type ActionState, type ImportedFields, createBotFull, importBotDocument, updateBot } from "../../actions";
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

const STEPS: { id: BotStep; label: string; hint: string; icon: IconName }[] = [
  { id: "training", label: "Entrenamiento", hint: "Qué sabe y cómo habla", icon: "brain" },
  { id: "model", label: "Modelo de IA", hint: "El cerebro del bot", icon: "chip" },
  { id: "channel", label: "Instagram", hint: "Dónde responde", icon: "plug" },
];

const invalidField = "border-red-500/70 hover:border-red-500 focus:border-red-500 focus:ring-red-500/15";

// Writes into an uncontrolled field the way typing would, so counters and the form's own listeners notice.
function setFieldValue(id: string, value: string) {
  const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
  if (!el) return;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function BotForm({
  mode,
  bot,
  accounts,
  documents,
  avatars = {},
  formRef,
  onNameChange,
}: {
  mode: "create" | "edit";
  bot: Bot;
  accounts: { id: string; username: string }[];
  documents: { id: string; filename: string; created_at: string }[];
  // Each connected account's Instagram photo, rendered on the server because the token never reaches the browser.
  avatars?: Record<string, React.ReactNode>;
  formRef?: React.RefObject<HTMLFormElement | null>;
  onNameChange?: (name: string) => void;
}) {
  const creating = mode === "create";
  const [state, setState] = useState<ActionState>(undefined);
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<BotStep>("training");
  const [reached, setReached] = useState(0);
  const [provider, setProvider] = useState<Provider>(bot.provider as Provider);
  const [method, setMethod] = useState<"manual" | "document">("manual");
  const [importing, startImport] = useTransition();
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [snap, setSnap] = useState<Record<string, string>>({
    name: bot.name,
    tone: bot.tone,
    context: bot.context,
    rules: bot.rules,
    provider: bot.provider,
    model: bot.model,
    api_key: "",
    ig_account_id: bot.ig_account_id ?? "",
  });
  const config = PROVIDERS[provider];
  const localForm = useRef<HTMLFormElement>(null);
  const form = formRef ?? localForm;
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const toneRef = useRef<HTMLInputElement>(null);
  const rulesRef = useRef<HTMLTextAreaElement>(null);

  const stepIndex = STEPS.findIndex((s) => s.id === tab);
  const lastStep = stepIndex === STEPS.length - 1;
  // What is still missing right now, read from the fields as they are typed (used to check each step).
  const live = collectMissing((k) => snap[k] ?? "", { storedHasKey: false, clearKey: false });
  const missing = state?.missing ?? [];
  const problem = (f: BotField) => missing.find((m) => m.field === f)?.message;
  const tabHasProblem = (id: string) => missing.some((m) => m.tab === id);

  function goTo(target: BotStep, id: string) {
    setTab(target);
    // The panel has to be visible before it can take focus.
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
    });
  }

  function go(index: number) {
    setTab(STEPS[index].id);
    setReached((r) => Math.max(r, index));
    requestAnimationFrame(() => form.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  // Next step: only when this one is complete; otherwise mark what is missing and stay.
  function next() {
    const here = live.filter((m) => m.tab === tab);
    if (here.length) {
      setState({ error: "Completa este paso para seguir. Te marcamos lo que falta.", missing: here });
      goTo(here[0].tab, here[0].field);
      return;
    }
    setState(undefined);
    go(stepIndex + 1);
  }

  // Submitted by hand rather than through the form's action: React resets a form once its action ends,
  // which would wipe what was typed whenever the server answers that something is missing.
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Pressing Enter in a field of an earlier step moves on instead of creating the bot half-made.
    if (creating && !lastStep) return next();
    const data = new FormData(e.currentTarget);
    start(async () => {
      const result = creating ? await createBotFull(undefined, data) : await updateBot(bot.id, undefined, data);
      setState(result);
      if (result?.missing?.length) goTo(result.missing[0].tab, result.missing[0].field);
    });
  }

  function applyFields(f: ImportedFields) {
    if (f.name) setFieldValue("name", f.name);
    if (f.context) setFieldValue("context", f.context);
    if (f.tone) setFieldValue("tone", f.tone);
    if (f.rules) setFieldValue("rules", f.rules);
    if (f.replyLength) (document.querySelector(`input[name=reply_length][value=${f.replyLength}]`) as HTMLInputElement | null)?.click();
  }

  function importFile(file: File | undefined) {
    if (!file || importing) return;
    const data = new FormData();
    data.set("file", file);
    setImportMsg(null);
    startImport(async () => {
      const res = await importBotDocument(data);
      if (res.error || !res.fields) return setImportMsg({ ok: false, text: res.error ?? "No se pudo leer el documento." });
      applyFields(res.fields);
      setMethod("manual");
      setImportMsg({
        ok: true,
        text: `Llené los campos con “${file.name}”. Revísalos y corrige lo que haga falta antes de seguir.`,
      });
    });
  }

  // Every panel stays mounted (just hidden) so one submit covers every step.
  const panel = (id: string) => ({
    id: `panel-${id}`,
    role: "tabpanel" as const,
    "aria-labelledby": `tab-${id}`,
    hidden: tab !== id,
  });

  const stepDone = (i: number) => i < reached && !live.some((m) => m.tab === STEPS[i].id);

  return (
    <div className="flex flex-col gap-8">
      {creating ? (
        <ol className="grid grid-cols-3 gap-2" aria-label="Pasos para crear el bot">
          {STEPS.map((s, i) => {
            const current = tab === s.id;
            const done = stepDone(i);
            const reachable = i <= reached;
            return (
              <li key={s.id}>
                <button
                  id={`tab-${s.id}`}
                  type="button"
                  role="tab"
                  aria-selected={current}
                  aria-controls={`panel-${s.id}`}
                  aria-current={current ? "step" : undefined}
                  disabled={!reachable}
                  onClick={() => reachable && go(i)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                    current ? "bg-raised ring-1 ring-limetext/60" : reachable ? "hover:bg-raised/60" : "opacity-50"
                  }`}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                      done ? "bg-lime text-onlime" : current ? "bg-raised text-limetext ring-1 ring-limetext" : "bg-raised text-muted"
                    }`}
                  >
                    {done ? <Icon name="check" className="size-4" /> : i + 1}
                  </span>
                  <span className="hidden min-w-0 flex-col sm:flex">
                    <span className="truncate text-sm font-medium">{s.label}</span>
                    <span className="truncate text-xs text-muted">{s.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div role="tablist" aria-label="Secciones del bot" className="flex gap-1 border-b border-line">
          {STEPS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`relative -mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm transition ${
                tab === t.id ? "border-lime font-medium text-white" : "border-transparent text-muted hover:text-white"
              }`}
            >
              <Icon name={t.icon} className="size-4" />
              {t.label}
              {tabHasProblem(t.id) && (
                <span className="size-2 rounded-full bg-red-500" role="img" aria-label="Falta información en esta sección" />
              )}
            </button>
          ))}
        </div>
      )}

      <form ref={form} onSubmit={submit} noValidate className="flex flex-col gap-10" onInput={(e) => {
        const t = e.target as HTMLInputElement;
        if (t.name) setSnap((s) => ({ ...s, [t.name]: t.value }));
        if (t.name === "name") onNameChange?.(t.value);
      }}>
        <div {...panel("training")} className="flex flex-col gap-12">
          {creating && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-semibold">¿Cómo quieres crear tu bot?</h2>
                <p className="text-sm text-muted">Rellena cada campo a mano, o sube un documento y AgentIG ordena la información por ti.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    { id: "manual", icon: "edit", title: "Rellenar a mano", text: "Escribes cada dato en su campo, paso a paso." },
                    { id: "document", icon: "file", title: "Cargar un documento", text: "Subes un archivo con los datos y el sistema los clasifica." },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setMethod(o.id)}
                    aria-pressed={method === o.id}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      method === o.id ? "border-limetext bg-raised ring-4 ring-limetext/10" : "border-line bg-panel hover:border-zinc-600"
                    }`}
                  >
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-raised ${method === o.id ? "text-limetext" : "text-muted"}`}>
                      <Icon name={o.icon} className="size-5" />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium">{o.title}</span>
                      <span className="text-sm text-muted">{o.text}</span>
                    </span>
                  </button>
                ))}
              </div>

              {method === "document" && (
                <div className="flex flex-col gap-4 rounded-2xl bg-panel p-5 ring-1 ring-line">
                  <div className="flex flex-col gap-1.5 text-sm">
                    <p className="font-medium">Cómo preparar el documento</p>
                    <ol className="ml-4 list-decimal text-muted marker:text-limetext">
                      <li>Descarga la plantilla y ábrela con cualquier editor de texto.</li>
                      <li>
                        Escribe tu información debajo de cada título (<span className="text-zinc-200">Nombre, Sobre el negocio, Tono, Reglas, Largo</span>).
                        No cambies los títulos.
                      </li>
                      <li>Guárdala y súbela aquí (.md, .txt, .pdf o .csv, hasta 4 MB).</li>
                    </ol>
                    <p className="text-muted">También sirve un documento propio sin plantilla: la IA ordena lo que diga.</p>
                  </div>
                  <a href="/api/plantilla-bot" download className={`${btnSecondary} w-fit`}>
                    <Icon name="file" className="size-4" /> Descargar plantilla
                  </a>
                  <label
                    className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                      importing ? "border-limetext" : "border-zinc-700 hover:border-limetext/70 hover:bg-raised/60"
                    }`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      importFile(e.dataTransfer.files[0]);
                    }}
                  >
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.csv"
                      aria-label="Subir el documento del bot"
                      disabled={importing}
                      onChange={(e) => {
                        importFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                    {importing ? <Spinner className="size-6 text-limetext" /> : <Icon name="upload" className="size-6 text-limetext" />}
                    <span className="text-[15px]">
                      {importing ? (
                        "Leyendo y ordenando tu documento…"
                      ) : (
                        <>
                          <span className="font-semibold text-limetext">Elige el documento</span> o arrástralo aquí
                        </>
                      )}
                    </span>
                  </label>
                </div>
              )}

              {importMsg && (
                <p role={importMsg.ok ? "status" : "alert"} className={`flex items-start gap-2 text-sm ${importMsg.ok ? "text-limetext" : "text-red-400"}`}>
                  <Icon name={importMsg.ok ? "check" : "alert"} className="mt-0.5 size-4 shrink-0" />
                  {importMsg.text}
                </p>
              )}
            </section>
          )}

          <Group title="Identidad" description="Cómo se llama el bot y cómo habla con tus clientes.">
            <Field label="Nombre del bot" htmlFor="name" error={problem("name")}>
              <input
                id="name"
                name="name"
                defaultValue={bot.name}
                maxLength={80}
                placeholder="Ej: Asistente de Dulce Hogar"
                aria-invalid={Boolean(problem("name")) || undefined}
                className={`${field} ${problem("name") ? invalidField : ""}`}
              />
            </Field>

            <Field label="Tono" htmlFor="tone" hint="Formal o cercano, si tutea, si usa emojis." error={problem("tone")}>
              <input
                id="tone"
                ref={toneRef}
                name="tone"
                defaultValue={bot.tone}
                maxLength={2000}
                placeholder="Cercano, con emojis moderados, tutea al cliente"
                aria-invalid={Boolean(problem("tone")) || undefined}
                className={`${field} ${problem("tone") ? invalidField : ""}`}
              />
              <Example text={EXAMPLES.tone} onUse={() => fill(toneRef.current, EXAMPLES.tone, ". ")} />
            </Field>

            <fieldset className="flex flex-col gap-3">
              <legend className="text-sm font-medium">Largo de las respuestas</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(REPLY_LENGTHS).map(([id, r]) => (
                  <label
                    key={id}
                    className="group relative flex cursor-pointer flex-col gap-1 rounded-xl border border-line bg-panel p-4 transition hover:border-zinc-600 has-[:checked]:border-limetext has-[:checked]:bg-raised has-[:checked]:ring-4 has-[:checked]:ring-limetext/10 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-limetext/20"
                  >
                    <input type="radio" name="reply_length" value={id} defaultChecked={bot.reply_length === id} className="peer sr-only" />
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

          <Group title="Conocimiento" description="Todo lo que el bot puede usar para responder. No inventa nada fuera de esto.">
            <Field
              label="Sobre tu negocio"
              htmlFor="context"
              hint="Qué vendes, precios, horarios, ubicación, envíos, formas de pago y preguntas frecuentes."
              error={problem("context")}
            >
              <LongField
                id="context"
                name="context"
                inputRef={contextRef}
                defaultValue={bot.context}
                rows={8}
                maxLength={20000}
                invalid={Boolean(problem("context"))}
                placeholder="Somos..., estamos en..., horario..., precios..."
              />
              <Example text={EXAMPLES.context} onUse={() => fill(contextRef.current, EXAMPLES.context, "\n\n")} />
            </Field>

            <Field label="Documentos" hint="Catálogos, listas de precios o políticas. El bot los lee y los usa como fuente al responder.">
              {creating ? (
                <p className="flex items-start gap-3 rounded-xl bg-panel p-4 text-sm text-muted ring-1 ring-line">
                  <Icon name="upload" className="mt-0.5 size-4 shrink-0" />
                  Podrás subir documentos en cuanto crees el bot.
                </p>
              ) : (
                <DocumentsPanel botId={bot.id} documents={documents} />
              )}
            </Field>
          </Group>

          <Group title="Límites" description="Lo que el bot debe hacer o evitar siempre.">
            <Field
              label="Reglas"
              htmlFor="rules"
              hint="Cómo tomar pedidos, cuándo pasar a una persona, temas prohibidos. Una por línea."
              error={problem("rules")}
            >
              <LongField
                id="rules"
                name="rules"
                inputRef={rulesRef}
                defaultValue={bot.rules}
                rows={5}
                maxLength={5000}
                invalid={Boolean(problem("rules"))}
                placeholder="No ofrecer descuentos. Para reservas, enviar al link de la bio."
              />
              <Example text={EXAMPLES.rules} onUse={() => fill(rulesRef.current, EXAMPLES.rules, "\n")} />
            </Field>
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
                  onChange={(v) => {
                    setProvider(v as Provider);
                    setSnap((s) => ({ ...s, provider: v, model: v === bot.provider ? bot.model : PROVIDERS[v as Provider].models[0] }));
                  }}
                  options={Object.entries(PROVIDERS).map(([id, p]) => ({
                    value: id,
                    label: p.label,
                    hint: p.requiresKey ? "Usa tu propia API key" : undefined,
                  }))}
                />
              </Field>
              <Field label="Modelo" htmlFor="model" error={problem("model")}>
                <input
                  id="model"
                  key={provider}
                  name="model"
                  list={`models-${provider}`}
                  defaultValue={provider === bot.provider ? bot.model : config.models[0]}
                  aria-invalid={Boolean(problem("model")) || undefined}
                  className={`${field} font-mono ${problem("model") ? invalidField : ""}`}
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
              htmlFor="api_key"
              hint={`${config.requiresKey ? "Requerida." : "Opcional: si la dejas vacía usa la gratuita."}${
                bot.has_api_key ? " Ya tienes una guardada; escribe otra solo si quieres reemplazarla." : ""
              }`}
              error={problem("api_key")}
            >
              <SecretField id="api_key" name="api_key" placeholder="sk-..." invalid={Boolean(problem("api_key"))} />
            </Field>
            {bot.has_api_key && (
              <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-muted">
                <input type="checkbox" name="clear_api_key" className="size-4 accent-lime" /> Borrar la API key guardada
              </label>
            )}
          </Group>
        </div>

        <div {...panel("channel")} className="flex flex-col gap-12">
          <Group title="Instagram" description="La cuenta cuyos DMs responderá este bot. Las cuentas se conectan en Configuración.">
            {accounts.length === 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-raised p-4 text-sm">
                <Icon name="alert" className="size-4 shrink-0 text-muted" />
                <span className="text-muted">Aún no tienes una cuenta de Instagram conectada.</span>
                <Link href="/dashboard/cuenta" className="font-medium text-limetext hover:underline">
                  Conectar una en Configuración
                </Link>
              </p>
            )}
            <Field label="Cuenta" htmlFor="ig_account_id" error={problem("ig_account_id")}>
              <Dropdown
                id="ig_account_id"
                name="ig_account_id"
                label="Cuenta de Instagram"
                defaultValue={bot.ig_account_id ?? ""}
                invalid={Boolean(problem("ig_account_id"))}
                onChange={(v) => setSnap((s) => ({ ...s, ig_account_id: v }))}
                options={[
                  { value: "", label: "Sin cuenta", hint: "El bot no responderá hasta que elijas una" },
                  ...accounts.map((a) => ({
                    value: a.id,
                    label: `@${a.username}`,
                    hint: "Cuenta de Instagram conectada",
                    leading: avatars[a.id] ?? (
                      <span className="ig-bg grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase text-[#fff]">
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

          {creating && (
            <Group title="Revisión" description="Antes de crear el bot, confirma que cada paso está completo.">
              <ul className="flex flex-col gap-2">
                {STEPS.map((s) => {
                  const gaps = live.filter((m) => m.tab === s.id);
                  return (
                    <li key={s.id} className="flex items-start gap-3 rounded-xl bg-panel p-4 ring-1 ring-line">
                      <span
                        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${
                          gaps.length ? "bg-red-950/60 text-red-400" : "bg-lime text-onlime"
                        }`}
                      >
                        <Icon name={gaps.length ? "alert" : "check"} className="size-3.5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-sm font-medium">{s.label}</span>
                        {gaps.length === 0 ? (
                          <span className="text-sm text-muted">Todo listo.</span>
                        ) : (
                          <span className="flex flex-col gap-0.5 text-sm text-muted">
                            {gaps.map((g) => (
                              <button
                                key={g.field}
                                type="button"
                                onClick={() => goTo(g.tab, g.field)}
                                className="w-fit text-left transition hover:text-white"
                              >
                                Falta: <span className="text-red-300 underline-offset-2 hover:underline">{g.label}</span>
                              </button>
                            ))}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Group>
          )}
        </div>

        {missing.length > 0 && (
          <div role="alert" className="flex flex-col gap-3 rounded-2xl bg-red-950/40 p-5 ring-1 ring-red-900/60">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-300">
              <Icon name="alert" className="size-4" />
              {state?.error}
            </p>
            <ul className="flex flex-col gap-1.5">
              {missing.map((m) => (
                <li key={m.field}>
                  <button
                    type="button"
                    onClick={() => goTo(m.tab, m.field)}
                    className="group flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-red-950/60"
                  >
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-400" />
                    <span className="flex flex-col">
                      <span className="font-medium text-white">
                        {m.label} <span className="font-normal text-red-300/80">· {STEPS.find((t) => t.id === m.tab)?.label}</span>
                      </span>
                      <span className="text-red-200/80">{m.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {creating && stepIndex > 0 && (
            <button type="button" onClick={() => go(stepIndex - 1)} className={btnSecondary}>
              <Icon name="arrowLeft" className="size-4" /> Atrás
            </button>
          )}
          {creating && !lastStep ? (
            <button type="button" onClick={next} className={`${btnPrimary} min-w-40`}>
              Siguiente <Icon name="arrowRight" className="size-4" />
            </button>
          ) : (
            <button disabled={pending} className={`${btnPrimary} min-w-40`}>
              {pending ? (
                <>
                  <Spinner /> {creating ? "Creando…" : "Guardando…"}
                </>
              ) : creating ? (
                "Crear bot"
              ) : (
                "Guardar cambios"
              )}
            </button>
          )}
          <div aria-live="polite" className="text-sm">
            {state?.error && missing.length === 0 && <p className="text-red-400">{state.error}</p>}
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
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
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
      {error && (
        <p className="flex items-start gap-1.5 text-[13px] text-red-400">
          <Icon name="alert" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}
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
