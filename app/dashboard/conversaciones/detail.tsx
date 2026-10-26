import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { Avatar, btnPrimary, btnSecondary } from "@/components/ui";
import { PAUSE_FOREVER_YEAR, customerName, isPaused, replyDeadline } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import type { TagFolder, TagItem } from "@/lib/tags";
import { formatDateTime, formatTime } from "@/lib/time";
import { pauseConversation, resumeConversation } from "../actions";
import { DetailFrame } from "./detail-frame";
import { ReplyBox } from "./reply-box";
import { TagPicker } from "./tag-picker";

type TagRef = { id: string; name: string };

export async function ConversationDetail({
  id,
  backHref,
  tz,
  library,
}: {
  id: string;
  backHref: string;
  tz: string;
  library: { tags: TagItem[]; folders: TagFolder[] };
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
      appliedIds={tags.map((t) => t.id)}
      library={library}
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

const yesNo = (v: boolean | null) => (v === null ? "—" : v ? "Sí" : "No");

function ProfilePanel({
  conversation: c,
  name,
  paused,
  botName,
  appliedIds,
  library,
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
  appliedIds: string[];
  library: { tags: TagItem[]; folders: TagFolder[] };
  firstMessageAt?: string;
  messageCount: number;
  tz: string;
}) {
  const pausedForever = c.paused_until?.startsWith(PAUSE_FOREVER_YEAR);

  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="rounded-full p-1 ring-2 ring-line">
          <Avatar src={c.customer_pic} name={name} size="size-24" />
        </span>
        <div className="flex flex-col items-center gap-2">
          <h3 className="flex items-center gap-1.5 text-xl font-semibold">
            {name}
            {c.customer_verified && <Icon name="verified" className="size-5 text-sky-400" />}
          </h3>
          {c.customer_username && (
            <a
              href={`https://instagram.com/${c.customer_username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-raised px-3 py-1.5 text-xs font-medium transition hover:text-limetext"
            >
              @{c.customer_username} <Icon name="external" className="size-3.5" />
            </a>
          )}
        </div>
      </header>

      <Link
        href={`/dashboard/contactos/${c.id}`}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:bg-raised"
      >
        <Icon name="users" className="size-4 text-muted" /> Ver el contacto completo
      </Link>

      <dl className="grid grid-cols-3 gap-2">
        <Stat icon="users" label="Seguidores" value={c.customer_followers?.toLocaleString("es") ?? "—"} />
        <Stat icon="userPlus" label="Te sigue" value={yesNo(c.customer_follows_you)} on={c.customer_follows_you === true} />
        <Stat icon="user" label="Lo sigues" value={yesNo(c.you_follow_customer)} on={c.you_follow_customer === true} />
      </dl>

      <section className="flex flex-col gap-2.5">
        <h3 className="text-sm font-semibold">Esta conversación</h3>
        <dl className="flex flex-col gap-1 rounded-2xl bg-raised p-1.5 text-sm">
          {botName && <Row icon="bot" label="Bot" value={botName} />}
          <Row icon="chat" label="Mensajes" value={messageCount.toLocaleString("es")} />
          {firstMessageAt && <Row icon="calendarDays" label="Primer mensaje" value={formatDateTime(firstMessageAt, tz)} />}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Bot en este chat</h3>
        <p
          className={`flex items-start gap-2.5 rounded-xl p-3 text-sm ${
            paused ? "bg-raised text-zinc-300" : "bg-lime/10 text-limetext"
          }`}
        >
          {paused ? (
            <Icon name="pause" className="mt-0.5 size-4 shrink-0" />
          ) : (
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-lime" />
          )}
          <span>
            {paused
              ? `En pausa ${pausedForever ? "hasta que lo reanudes" : `hasta ${formatDateTime(c.paused_until!, tz)}`}. Tú respondes desde Instagram o desde aquí.`
              : "Está respondiendo a este cliente."}
          </span>
        </p>
        {paused ? (
          <form action={resumeConversation.bind(null, c.id)}>
            <SubmitButton className={`${btnPrimary} w-full`}>
              <Icon name="play" className="size-4" /> Reanudar bot
            </SubmitButton>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <form action={pauseConversation.bind(null, c.id, 12)}>
              <SubmitButton className={`${btnSecondary} w-full px-2`}>
                <Icon name="clock" className="size-4" /> 12 horas
              </SubmitButton>
            </form>
            <form action={pauseConversation.bind(null, c.id, null)}>
              <SubmitButton className={`${btnSecondary} w-full px-2`}>
                <Icon name="pause" className="size-4" /> Siempre
              </SubmitButton>
            </form>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Etiquetas</h3>
        <TagPicker conversationId={c.id} tags={library.tags} folders={library.folders} appliedIds={appliedIds} />
      </section>
    </div>
  );
}

function Stat({ icon, label, value, on }: { icon: IconName; label: string; value: string; on?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-raised px-2 py-3.5 text-center">
      <Icon name={icon} className={`size-5 ${on ? "text-limetext" : "text-muted"}`} />
      <dd className="font-display text-xl font-semibold leading-none tabular-nums">{value}</dd>
      <dt className="text-[11px] text-muted">{label}</dt>
    </div>
  );
}

function Row({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
      <Icon name={icon} className="size-4 shrink-0 text-muted" />
      <dt className="text-muted">{label}</dt>
      <dd className="ml-auto truncate text-right font-medium">{value}</dd>
    </div>
  );
}
