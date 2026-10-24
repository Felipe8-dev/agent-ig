import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPill, card } from "@/components/ui";
import { isPaused } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import { deleteBot, deleteDocument } from "../../actions";
import { BotForm } from "./bot-form";
import { DocumentUpload } from "./document-upload";
import { TestChat } from "./test-chat";

export default async function BotPage(props: PageProps<"/dashboard/bot/[id]">) {
  const { id } = await props.params;
  const { supabase } = await requireUser();

  const { data: bot } = await supabase
    .from("bots")
    .select("id, name, context, tone, rules, reply_length, provider, model, has_api_key, active, ig_account_id")
    .eq("id", id)
    .maybeSingle();
  if (!bot) notFound();

  const [{ data: accounts }, { data: documents }, { data: conversations }] = await Promise.all([
    supabase.from("ig_accounts").select("id, username").order("created_at"),
    supabase.from("documents").select("id, filename, created_at").eq("bot_id", id).order("created_at"),
    supabase
      .from("conversations")
      .select("id, ig_sender_id, last_message_at, paused_until")
      .eq("bot_id", id)
      .order("last_message_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-3">
        <Link href="/dashboard" className="w-fit text-sm text-muted hover:text-lime">
          ← Volver al panel
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{bot.name}</h1>
          <StatusPill active={bot.active} />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          <BotForm bot={bot} accounts={accounts ?? []} />

          <section className={`${card} flex flex-col gap-4 p-6`}>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">Documentos</h2>
              <p className="text-sm text-muted">
                Catálogos, preguntas frecuentes o políticas. El bot los usa como fuente al responder.
              </p>
            </div>
            {documents?.length ? (
              <ul className="flex flex-col gap-2">
                {documents.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-ink px-4 py-2.5 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="rounded bg-lime/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-lime">
                        {d.filename.split(".").pop()}
                      </span>
                      <span className="truncate">{d.filename}</span>
                    </span>
                    <form action={deleteDocument.bind(null, bot.id, d.id)}>
                      <button className="text-zinc-500 hover:text-red-400">Quitar</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : null}
            <DocumentUpload botId={bot.id} />
          </section>

          <section className={`${card} flex flex-col gap-4 p-6`}>
            <h2 className="text-lg font-semibold">Conversaciones</h2>
            {conversations?.length ? (
              <ul className="flex flex-col divide-y divide-line">
                {conversations.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/dashboard/bot/${bot.id}/c/${c.id}`}
                      className="flex items-center justify-between gap-3 py-3 text-sm hover:text-lime"
                    >
                      <span className="flex items-center gap-3">
                        <span className="grid size-8 place-items-center rounded-full bg-raised font-mono text-xs text-muted">
                          {c.ig_sender_id.slice(-2)}
                        </span>
                        Cliente {c.ig_sender_id.slice(-6)}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-muted">
                        {isPaused(c.paused_until) && (
                          <span className="rounded-full bg-raised px-2 py-0.5 text-zinc-300">Respondiendo tú</span>
                        )}
                        {new Date(c.last_message_at).toLocaleString("es")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Todavía no hay conversaciones. Aparecerán aquí cuando el bot responda DMs.</p>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-red-950 p-6">
            <h2 className="font-semibold text-red-400">Zona de peligro</h2>
            <p className="text-sm text-muted">Elimina el bot, sus documentos y sus conversaciones. No se puede deshacer.</p>
            <form action={deleteBot.bind(null, bot.id)}>
              <button className="rounded-xl border border-red-900 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-950">
                Eliminar bot
              </button>
            </form>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <TestChat botId={bot.id} />
        </aside>
      </div>
    </main>
  );
}
