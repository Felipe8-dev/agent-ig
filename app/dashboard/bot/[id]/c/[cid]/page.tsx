import Link from "next/link";
import { notFound } from "next/navigation";
import { btnSecondary } from "@/components/ui";
import { isPaused } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import { resumeConversation } from "../../../../actions";

export default async function ConversationPage(props: PageProps<"/dashboard/bot/[id]/c/[cid]">) {
  const { id, cid } = await props.params;
  const { supabase } = await requireUser();

  const { data: conversation } = await supabase
    .from("conversations")
    .select("id, ig_sender_id, paused_until")
    .eq("id", cid)
    .eq("bot_id", id)
    .maybeSingle();
  if (!conversation) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, role, content, created_at, from_owner")
    .eq("conversation_id", cid)
    .order("created_at")
    .limit(500);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-3">
        <Link href={`/dashboard/bot/${id}`} className="w-fit text-sm text-muted hover:text-lime">
          ← Volver al bot
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Cliente {conversation.ig_sender_id.slice(-6)}</h1>
      </header>
      {isPaused(conversation.paused_until) && conversation.paused_until && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm sm:flex-row sm:items-center">
          <span className="text-muted">
            Respondiste tú desde Instagram, así que el bot está en pausa en este chat hasta las{" "}
            <span className="text-white">
              {new Date(conversation.paused_until).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}
            </span>
            .
          </span>
          <form action={resumeConversation.bind(null, id, cid)}>
            <button className={btnSecondary}>Reanudar bot</button>
          </form>
        </div>
      )}
      <ol className="flex flex-col gap-2 rounded-2xl border border-line bg-panel p-4">
        {messages?.map((m) => (
          <li
            key={m.id}
            className={`flex max-w-[85%] flex-col gap-1 rounded-2xl px-3 py-2 text-sm ${
              m.role === "user"
                ? "self-start rounded-bl-md bg-raised text-zinc-200"
                : m.from_owner
                  ? "self-end rounded-br-md border border-lime/40 text-white"
                  : "self-end rounded-br-md bg-lime text-ink"
            }`}
          >
            <span className="whitespace-pre-wrap">{m.content}</span>
            <time className="text-xs opacity-60">
              {m.role === "assistant" && (m.from_owner ? "Tú · " : "Bot · ")}
              {new Date(m.created_at).toLocaleString("es")}
            </time>
          </li>
        ))}
      </ol>
    </main>
  );
}
