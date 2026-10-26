import Link from "next/link";
import { notFound } from "next/navigation";
import { FlashToast } from "@/components/flash-toast";
import { Icon } from "@/components/icons";
import { StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { accountAvatars } from "../account-avatars";
import { BotWorkspace } from "./bot-workspace";
import { DeleteBotButton } from "./delete-bot-button";

export default async function BotPage(props: PageProps<"/dashboard/bot/[id]">) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const { supabase, user } = await requireUser();

  const { data: bot } = await supabase
    .from("bots")
    .select("id, name, context, tone, rules, reply_length, provider, model, has_api_key, active, ig_account_id")
    .eq("id", id)
    .maybeSingle();
  if (!bot) notFound();

  const [{ data: accounts }, { data: documents }, { count: conversationCount }] = await Promise.all([
    supabase.from("ig_accounts").select("id, username, is_demo").order("created_at"),
    supabase.from("documents").select("id, filename, created_at").eq("bot_id", id).order("created_at"),
    supabase.from("conversations").select("id", { count: "exact", head: true }).eq("bot_id", id),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      {sp.creado === "1" && (
        <FlashToast
          message={
            Number(sp.docfail) > 0
              ? `Bot creado, pero ${sp.docfail} ${Number(sp.docfail) === 1 ? "documento no se pudo subir" : "documentos no se pudieron subir"}. Súbelos de nuevo en Entrenamiento.`
              : "Bot creado y listo para probar."
          }
          durationMs={Number(sp.docfail) > 0 ? 6000 : 3500}
        />
      )}
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard/bots"
            className="inline-flex w-fit items-center gap-1.5 text-sm text-muted transition hover:text-white"
          >
            <Icon name="arrowLeft" className="size-4" /> Mis bots
          </Link>
          <DeleteBotButton botId={bot.id} name={bot.name} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h1 className="text-3xl font-semibold">{bot.name}</h1>
            <StatusPill active={bot.active} />
          </div>
          <Link
            href={`/dashboard/conversaciones?bot=${bot.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-white"
          >
            {conversationCount
              ? `${conversationCount} ${conversationCount === 1 ? "conversación" : "conversaciones"}`
              : "Sin conversaciones todavía"}
            <Icon name="arrowRight" className="size-3.5" />
          </Link>
        </div>
      </header>

      <BotWorkspace
        mode="edit"
        bot={bot}
        accounts={accounts ?? []}
        documents={documents ?? []}
        avatars={accountAvatars(user.id, accounts ?? [])}
      />
    </main>
  );
}
