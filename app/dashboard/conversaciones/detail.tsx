import Link from "next/link";
import { Avatar, Tag, btnPrimary, btnSecondary, card, field } from "@/components/ui";
import { PAUSE_FOREVER_YEAR, customerName, isPaused } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import { formatDateTime, formatTime } from "@/lib/time";
import { addTag, pauseConversation, removeTag, resumeConversation } from "../actions";

type TagRef = { id: string; name: string };

export async function ConversationDetail({
  id,
  backHref,
  tz,
  allTags,
}: {
  id: string;
  backHref: string;
  tz: string;
  allTags: TagRef[];
}) {
  const { supabase } = await requireUser();
  const [{ data: c }, { data: messages }] = await Promise.all([
    supabase
      .from("conversations")
      .select(
        "id, bot_id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_follows_you, you_follow_customer, customer_verified, paused_until, last_message_at, bots(name), conversation_tags(tags(id, name))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, role, content, created_at, from_owner")
      .eq("conversation_id", id)
      .order("created_at")
      .limit(500),
  ]);

  if (!c) {
    return <p className="m-auto p-8 text-sm text-muted">Conversación no encontrada.</p>;
  }

  const name = customerName(c);
  const paused = isPaused(c.paused_until);
  const botName = (c.bots as unknown as { name: string } | null)?.name;
  const tags = (c.conversation_tags as unknown as { tags: TagRef | null }[])
    .map((ct) => ct.tags)
    .filter((t): t is TagRef => Boolean(t));

  const profile = (
    <ProfilePanel
      conversation={c}
      name={name}
      paused={paused}
      botName={botName}
      tags={tags}
      allTags={allTags}
      firstMessageAt={messages?.[0]?.created_at}
      messageCount={messages?.length ?? 0}
      tz={tz}
    />
  );

  const dayKey = (iso: string) => new Date(iso).toLocaleDateString("es", { timeZone: tz, dateStyle: "full" });

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-screen">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link href={backHref} className="text-muted hover:text-lime lg:hidden" aria-label="Volver">
          ←
        </Link>
        <Avatar src={c.customer_pic} name={name} size="size-10" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{name}</span>
          <span className="truncate text-xs text-muted">
            {c.customer_username ? `@${c.customer_username}` : "Usuario de Instagram"}
            {botName && ` · ${botName}`}
          </span>
        </div>
        <span
          className={`hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:inline ${
            paused ? "bg-raised text-zinc-300" : "bg-lime/10 text-lime"
          }`}
        >
          {paused ? "⏸ Bot en pausa" : "● Bot respondiendo"}
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <details className="group border-b border-line xl:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm text-lime">
              <span>Ver usuario y opciones</span>
              <span className="transition group-open:rotate-180">⌄</span>
            </summary>
            <div className="px-4 pb-4">{profile}</div>
          </details>

          {/* column-reverse keeps the newest message in view without client-side scrolling */}
          <div className="flex flex-1 flex-col-reverse overflow-y-auto px-4 py-5">
            <ol className="flex flex-col gap-2">
              {messages?.map((m, i) => {
                const newDay = i === 0 || dayKey(messages[i - 1].created_at) !== dayKey(m.created_at);
                return (
                  <li key={m.id} className="flex flex-col gap-2">
                    {newDay && (
                      <span className="my-2 self-center rounded-full bg-raised px-3 py-1 text-[11px] text-muted first-letter:uppercase">
                        {dayKey(m.created_at)}
                      </span>
                    )}
                    <div
                      className={`flex max-w-[80%] flex-col gap-1 rounded-2xl px-3.5 py-2 text-sm ${
                        m.role === "user"
                          ? "self-start rounded-bl-md bg-raised text-zinc-100"
                          : m.from_owner
                            ? "self-end rounded-br-md border border-lime/40 text-white"
                            : "self-end rounded-br-md bg-lime text-ink"
                      }`}
                    >
                      <span className="whitespace-pre-wrap">{m.content}</span>
                      <span className="text-[11px] opacity-60">
                        {m.role === "assistant" && (m.from_owner ? "Tú · " : "Bot · ")}
                        {formatTime(m.created_at, tz)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-line p-4 xl:block">{profile}</aside>
      </div>
    </div>
  );
}

function ProfilePanel({
  conversation: c,
  name,
  paused,
  botName,
  tags,
  allTags,
  firstMessageAt,
  messageCount,
  tz,
}: {
  conversation: {
    id: string;
    customer_username: string | null;
    customer_pic: string | null;
    customer_followers: number | null;
    customer_follows_you: boolean | null;
    you_follow_customer: boolean | null;
    customer_verified: boolean | null;
    paused_until: string | null;
  };
  name: string;
  paused: boolean;
  botName?: string;
  tags: TagRef[];
  allTags: TagRef[];
  firstMessageAt?: string;
  messageCount: number;
  tz: string;
}) {
  const yesNo = (v: boolean | null) => (v === null ? "—" : v ? "Sí" : "No");
  const pausedForever = c.paused_until?.startsWith(PAUSE_FOREVER_YEAR);
  const unusedTags = allTags.filter((t) => !tags.some((x) => x.id === t.id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <Avatar src={c.customer_pic} name={name} size="size-20" />
        <div className="flex flex-col">
          <span className="font-semibold">
            {name} {c.customer_verified && <span className="text-sky-400" title="Verificado">✓</span>}
          </span>
          {c.customer_username && (
            <a
              href={`https://instagram.com/${c.customer_username}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-lime hover:underline"
            >
              @{c.customer_username} ↗
            </a>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Fact label="Seguidores" value={c.customer_followers?.toLocaleString("es") ?? "—"} />
        <Fact label="Te sigue" value={yesNo(c.customer_follows_you)} />
        <Fact label="Lo sigues" value={yesNo(c.you_follow_customer)} />
      </dl>

      <dl className={`${card} flex flex-col divide-y divide-line text-sm`}>
        {botName && <Row label="Bot" value={botName} />}
        <Row label="Mensajes" value={String(messageCount)} />
        {firstMessageAt && <Row label="Primer mensaje" value={formatDateTime(firstMessageAt, tz)} />}
      </dl>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">Bot en este chat</h3>
        {paused ? (
          <>
            <p className="text-sm text-muted">
              En pausa {pausedForever ? "hasta que lo reanudes" : `hasta ${formatDateTime(c.paused_until!, tz)}`}. Tú
              respondes desde Instagram.
            </p>
            <form action={resumeConversation.bind(null, c.id)}>
              <button className={`${btnPrimary} w-full`}>▶ Reanudar bot</button>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">El bot está respondiendo. Páusalo si quieres atender tú a este cliente.</p>
            <div className="grid grid-cols-2 gap-2">
              <form action={pauseConversation.bind(null, c.id, 12)}>
                <button className={`${btnSecondary} w-full px-2`}>⏸ 12 horas</button>
              </form>
              <form action={pauseConversation.bind(null, c.id, null)}>
                <button className={`${btnSecondary} w-full px-2`}>⏸ Siempre</button>
              </form>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">Etiquetas</h3>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Tag key={t.id} name={t.name}>
                <form action={removeTag.bind(null, c.id, t.id)} className="contents">
                  <button className="opacity-60 hover:opacity-100" aria-label={`Quitar ${t.name}`}>
                    ×
                  </button>
                </form>
              </Tag>
            ))}
          </div>
        )}
        <form action={addTag.bind(null, c.id)} className="flex gap-2">
          <input
            name="name"
            list={`tags-${c.id}`}
            required
            maxLength={30}
            placeholder="Ej: cliente VIP, pedido, reclamo"
            className={`${field} py-2`}
          />
          <datalist id={`tags-${c.id}`}>
            {unusedTags.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
          <button className={`${btnSecondary} px-3`}>Agregar</button>
        </form>
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-ink px-2 py-2.5">
      <dd className="font-semibold">{value}</dd>
      <dt className="text-[11px] text-muted">{label}</dt>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}
