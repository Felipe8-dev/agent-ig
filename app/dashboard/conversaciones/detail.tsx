import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { Avatar, Tag, btnPrimary, btnSecondary, field } from "@/components/ui";
import { PAUSE_FOREVER_YEAR, customerName, isPaused, replyDeadline } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import { formatDateTime, formatTime } from "@/lib/time";
import { addTag, pauseConversation, removeTag, resumeConversation } from "../actions";
import { DetailFrame } from "./detail-frame";
import { ReplyBox } from "./reply-box";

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

  const lastCustomerAt = messages?.findLast((m) => m.role === "user")?.created_at;
  const deadline = replyDeadline(lastCustomerAt);

  const dayKey = (iso: string) => new Date(iso).toLocaleDateString("es", { timeZone: tz, dateStyle: "full" });

  return (
    <DetailFrame
      backHref={backHref}
      profile={profile}
      header={
        <>
          <Avatar src={c.customer_pic} name={name} size="size-10" />
          <span className="truncate font-semibold">{name}</span>
        </>
      }
    >
      {/* column-reverse keeps the newest message in view without client-side scrolling */}
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-4 py-5">
        <ol className="flex flex-col gap-2">
          {messages?.map((m, i) => {
            const newDay = i === 0 || dayKey(messages[i - 1].created_at) !== dayKey(m.created_at);
            return (
              <li key={m.id} className="flex flex-col gap-2">
                {newDay && (
                  <span className="my-2 self-center text-xs text-muted first-letter:uppercase">{dayKey(m.created_at)}</span>
                )}
                <div
                  className={`flex max-w-[80%] flex-col gap-1 rounded-2xl px-3.5 py-2 text-sm ${
                    m.role === "user"
                      ? "self-start rounded-bl-md bg-raised text-zinc-100"
                      : m.from_owner
                        ? "self-end rounded-br-md border border-limetext/40 text-white"
                        : "self-end rounded-br-md bg-lime text-onlime"
                  }`}
                >
                  <span className="whitespace-pre-wrap">{m.content}</span>
                  <span className="text-[11px] opacity-70">
                    {m.role === "assistant" && (m.from_owner ? "Tú · " : "Bot · ")}
                    {formatTime(m.created_at, tz)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <ReplyBox conversationId={c.id} deadline={deadline} paused={paused} />
    </DetailFrame>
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Avatar src={c.customer_pic} name={name} size="size-20" />
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex items-center gap-1.5 font-semibold">
            {name}
            {c.customer_verified && <Icon name="verified" className="size-4 text-sky-400" />}
          </span>
          {c.customer_username && (
            <a
              href={`https://instagram.com/${c.customer_username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-limetext hover:underline"
            >
              @{c.customer_username} <Icon name="external" className="size-3.5" />
            </a>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Fact label="Seguidores" value={c.customer_followers?.toLocaleString("es") ?? "—"} />
        <Fact label="Te sigue" value={yesNo(c.customer_follows_you)} />
        <Fact label="Lo sigues" value={yesNo(c.you_follow_customer)} />
      </dl>

      <dl className="flex flex-col text-sm">
        {botName && <Row label="Bot" value={botName} />}
        <Row label="Mensajes" value={String(messageCount)} />
        {firstMessageAt && <Row label="Primer mensaje" value={formatDateTime(firstMessageAt, tz)} />}
      </dl>

      <section className="flex flex-col gap-2.5">
        <h3 className="text-sm font-medium">Bot en este chat</h3>
        {paused ? (
          <>
            <p className="text-sm text-muted">
              En pausa {pausedForever ? "hasta que lo reanudes" : `hasta ${formatDateTime(c.paused_until!, tz)}`}. Tú
              respondes desde Instagram.
            </p>
            <form action={resumeConversation.bind(null, c.id)}>
              <SubmitButton className={`${btnPrimary} w-full`}>
                <Icon name="play" className="size-4" /> Reanudar bot
              </SubmitButton>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">El bot está respondiendo. Páusalo si quieres atender tú a este cliente.</p>
            <div className="grid grid-cols-2 gap-2">
              <form action={pauseConversation.bind(null, c.id, 12)}>
                <SubmitButton className={`${btnSecondary} w-full px-2`}>
                  <Icon name="pause" className="size-4" /> 12 horas
                </SubmitButton>
              </form>
              <form action={pauseConversation.bind(null, c.id, null)}>
                <SubmitButton className={`${btnSecondary} w-full px-2`}>
                  <Icon name="pause" className="size-4" /> Siempre
                </SubmitButton>
              </form>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <h3 className="text-sm font-medium">Etiquetas</h3>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Tag key={t.id} name={t.name}>
                <form action={removeTag.bind(null, c.id, t.id)} className="contents">
                  <SubmitButton className="text-muted transition hover:text-white" aria-label={`Quitar ${t.name}`}>
                    <Icon name="x" className="size-3.5" />
                  </SubmitButton>
                </form>
              </Tag>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Sin etiquetas todavía.</p>
        )}
        <form action={addTag.bind(null, c.id)} className="flex gap-2">
          <input
            name="name"
            list={`tags-${c.id}`}
            required
            maxLength={30}
            aria-label="Nueva etiqueta"
            placeholder="Ej: cliente VIP, pedido, reclamo"
            className={`${field} py-2`}
          />
          <datalist id={`tags-${c.id}`}>
            {unusedTags.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
          <SubmitButton className={`${btnSecondary} px-3`}>Agregar</SubmitButton>
        </form>
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dd className="font-semibold tabular-nums">{value}</dd>
      <dt className="text-xs text-muted">{label}</dt>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 py-2.5 first:pt-0">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate text-right">{value}</dd>
    </div>
  );
}
