import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, btnPrimary, btnSecondary } from "@/components/ui";
import { PAUSE_FOREVER_YEAR, customerName, isPaused } from "@/lib/conversations";
import { formatDuration, summarizeMessages } from "@/lib/contacts";
import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary } from "@/lib/tags";
import { formatDateTime, getTimeZone } from "@/lib/time";
import { TagPicker } from "../../conversaciones/tag-picker";

export default async function ContactPage(props: PageProps<"/dashboard/contactos/[id]">) {
  const { id } = await props.params;
  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);

  const [{ data: c }, { data: messages }, library] = await Promise.all([
    supabase
      .from("conversations")
      .select(
        "id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_follows_you, you_follow_customer, customer_verified, paused_until, last_message_at, bots(name), conversation_tags(tags(id, name))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, role, content, created_at, from_owner")
      .eq("conversation_id", id)
      .order("created_at")
      .limit(1000),
    loadTagLibrary(supabase),
  ]);
  if (!c) notFound();

  const name = customerName(c);
  const bot = (c.bots as unknown as { name: string } | null)?.name;
  const applied = (c.conversation_tags as unknown as { tags: { id: string } | null }[])
    .map((ct) => ct.tags?.id)
    .filter((x): x is string => Boolean(x));
  const sum = summarizeMessages(messages ?? []);
  const paused = isPaused(c.paused_until);
  const pausedForever = c.paused_until?.startsWith(PAUSE_FOREVER_YEAR);
  const recent = (messages ?? []).slice(-6).reverse();
  const yesNo = (v: boolean | null) => (v === null ? "—" : v ? "Sí" : "No");
  const times = (n: number) => `${n.toLocaleString("es")} ${n === 1 ? "vez" : "veces"}`;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/dashboard/contactos" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted transition hover:text-white">
        <Icon name="arrowLeft" className="size-4" /> Contactos
      </Link>

      <header className="flex flex-col gap-5 rounded-2xl bg-panel p-6 sm:flex-row sm:items-center">
        <span className="shrink-0 rounded-full p-1 ring-2 ring-line">
          <Avatar src={c.customer_pic} name={name} size="size-24" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h1 className="flex items-center gap-2 truncate text-3xl font-semibold">
            {name}
            {c.customer_verified && <Icon name="verified" className="size-6 shrink-0 text-sky-400" />}
          </h1>
          <p className="truncate text-sm text-muted">
            {c.customer_username ? `@${c.customer_username}` : "Usuario de Instagram"}
            {sum.firstAt ? ` · contacto desde el ${formatDateTime(sum.firstAt, tz)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/dashboard/conversaciones?c=${c.id}`} className={btnPrimary}>
            <Icon name="chat" className="size-4" /> Abrir conversación
          </Link>
          {c.customer_username && (
            <a href={`https://instagram.com/${c.customer_username}`} target="_blank" rel="noreferrer" className={btnSecondary}>
              <Icon name="external" className="size-4" /> Instagram
            </a>
          )}
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon="users" label="Seguidores" value={c.customer_followers?.toLocaleString("es") ?? "—"} />
        <Stat icon="userPlus" label="Te sigue" value={yesNo(c.customer_follows_you)} on={c.customer_follows_you === true} />
        <Stat icon="user" label="Lo sigues" value={yesNo(c.you_follow_customer)} on={c.you_follow_customer === true} />
        <Stat icon="chat" label="Mensajes" value={sum.total.toLocaleString("es")} />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl bg-panel p-6">
            <h2 className="text-lg font-semibold">Actividad</h2>
            <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              <Row label="Primer mensaje" value={sum.firstAt ? formatDateTime(sum.firstAt, tz) : "—"} />
              <Row label="Último mensaje" value={sum.lastAt ? formatDateTime(sum.lastAt, tz) : "—"} />
              <Row label="Escribió" value={times(sum.fromCustomer)} />
              <Row label="Respondió el bot" value={times(sum.fromBot)} />
              <Row label="Respondiste tú" value={times(sum.fromOwner)} />
              <Row label="Tiempo medio de respuesta" value={sum.avgReplyMs !== null ? formatDuration(sum.avgReplyMs) : "—"} />
              <Row label="Bot" value={bot ?? "—"} />
              <Row
                label="Bot en este chat"
                value={paused ? (pausedForever ? "En pausa" : `En pausa hasta ${formatDateTime(c.paused_until!, tz)}`) : "Respondiendo"}
              />
            </dl>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl bg-panel p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Últimos mensajes</h2>
              <Link
                href={`/dashboard/conversaciones?c=${c.id}`}
                className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-white"
              >
                Ver todo <Icon name="arrowRight" className="size-3.5" />
              </Link>
            </div>
            {recent.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {recent.map((m) => (
                  <li key={m.id} className="flex items-start gap-3 rounded-xl bg-raised px-4 py-3">
                    <span
                      className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        m.role === "user" ? "bg-panel text-zinc-200" : m.from_owner ? "bg-lime/15 text-limetext" : "bg-lime text-onlime"
                      }`}
                    >
                      {m.role === "user" ? "Cliente" : m.from_owner ? "Tú" : "Bot"}
                    </span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="line-clamp-2 whitespace-pre-wrap">{m.content}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted">{formatDateTime(m.created_at, tz)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Todavía no hay mensajes.</p>
            )}
          </section>
        </div>

        <section className="flex flex-col gap-4 rounded-2xl bg-panel p-6">
          <h2 className="text-lg font-semibold">Etiquetas</h2>
          <TagPicker conversationId={c.id} tags={library.tags} folders={library.folders} appliedIds={applied} />
        </section>
      </div>
    </main>
  );
}

function Stat({ icon, label, value, on }: { icon: IconName; label: string; value: string; on?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-panel p-4">
      <Icon name={icon} className={`size-6 shrink-0 ${on ? "text-limetext" : "text-muted"}`} />
      <div className="flex min-w-0 flex-col">
        <dd className="font-display text-3xl font-semibold leading-none tabular-nums">{value}</dd>
        <dt className="mt-1 text-xs text-muted">{label}</dt>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 rounded-xl px-3 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
