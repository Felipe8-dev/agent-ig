import Link from "next/link";
import { after } from "next/server";
import { Avatar, Tag, field } from "@/components/ui";
import { customerName, isPaused } from "@/lib/conversations";
import { profileIsStale, syncStaleProfiles } from "@/lib/customer-profiles";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone, hoursAgo, startOfDay } from "@/lib/time";
import { ConversationDetail } from "./detail";

const ESTADOS = [
  ["", "Todas"],
  ["pendiente", "Sin responder"],
  ["bot", "Respondió el bot"],
  ["tu", "Respondiste tú"],
  ["pausada", "En pausa"],
] as const;

const TIEMPOS = [
  ["", "Todo"],
  ["1h", "Última hora"],
  ["12h", "12 horas"],
  ["hoy", "Hoy"],
  ["ayer", "Ayer"],
  ["7d", "7 días"],
  ["30d", "30 días"],
] as const;

type Filters = { c?: string; t?: string; estado?: string; tag?: string; bot?: string; q?: string };

function hrefWith(filters: Filters, patch: Partial<Filters>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...filters, ...patch })) if (v) params.set(k, v);
  const qs = params.toString();
  return `/dashboard/conversaciones${qs ? `?${qs}` : ""}`;
}

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : undefined;
}

export default async function InboxPage(props: PageProps<"/dashboard/conversaciones">) {
  const sp = await props.searchParams;
  const filters: Filters = {
    c: one(sp.c),
    t: one(sp.t),
    estado: one(sp.estado),
    tag: one(sp.tag),
    bot: one(sp.bot),
    q: one(sp.q)?.trim(),
  };
  const { supabase } = await requireUser();
  const tz = await getTimeZone();

  let query = supabase
    .from("conversations")
    .select(
      "id, ig_sender_id, customer_name, customer_username, customer_pic, last_sender, last_message_preview, last_message_at, paused_until, profile_fetched_at, conversation_tags(tags(id, name))",
    )
    .order("last_message_at", { ascending: false })
    .limit(100);

  if (filters.t === "1h") query = query.gte("last_message_at", hoursAgo(1).toISOString());
  else if (filters.t === "12h") query = query.gte("last_message_at", hoursAgo(12).toISOString());
  else if (filters.t === "hoy") query = query.gte("last_message_at", startOfDay(tz).toISOString());
  else if (filters.t === "ayer")
    query = query
      .gte("last_message_at", startOfDay(tz, 1).toISOString())
      .lt("last_message_at", startOfDay(tz).toISOString());
  else if (filters.t === "7d") query = query.gte("last_message_at", startOfDay(tz, 6).toISOString());
  else if (filters.t === "30d") query = query.gte("last_message_at", startOfDay(tz, 29).toISOString());

  if (filters.estado === "pendiente") query = query.eq("last_sender", "customer");
  else if (filters.estado === "bot") query = query.eq("last_sender", "bot");
  else if (filters.estado === "tu") query = query.eq("last_sender", "owner");
  else if (filters.estado === "pausada") query = query.gt("paused_until", new Date().toISOString());

  if (filters.tag) {
    const { data: tagged } = await supabase.from("conversation_tags").select("conversation_id").eq("tag_id", filters.tag);
    query = query.in("id", (tagged ?? []).map((t) => t.conversation_id));
  }
  if (filters.bot) query = query.eq("bot_id", filters.bot);
  if (filters.q) {
    // Characters that would break PostgREST's or() syntax are dropped.
    const q = filters.q.replace(/[,()*%\\]/g, " ").trim();
    if (q) query = query.or(`customer_name.ilike.*${q}*,customer_username.ilike.*${q}*,last_message_preview.ilike.*${q}*`);
  }

  const [{ data: conversations }, { data: tags }, { data: bots }] = await Promise.all([
    query,
    supabase.from("tags").select("id, name").order("name"),
    supabase.from("bots").select("id, name").order("created_at"),
  ]);

  const stale = (conversations ?? []).filter((c) => profileIsStale(c.profile_fetched_at)).map((c) => c.id);
  if (stale.length) after(() => syncStaleProfiles(stale.slice(0, 20)));

  const hasFilters = Boolean(filters.t || filters.estado || filters.tag || filters.bot || filters.q);

  return (
    <main className="flex min-h-0 flex-1">
      <section
        className={`${filters.c ? "hidden lg:flex" : "flex"} w-full flex-col border-r border-line lg:sticky lg:top-0 lg:h-screen lg:w-[400px] lg:shrink-0`}
      >
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight">Conversaciones</h1>
            {hasFilters && (
              <Link href={hrefWith({ c: filters.c }, {})} className="text-xs text-muted hover:text-lime">
                Limpiar filtros
              </Link>
            )}
          </div>

          <form action="/dashboard/conversaciones" className="flex gap-2">
            {(["t", "estado", "tag", "bot"] as const).map((k) =>
              filters[k] ? <input key={k} type="hidden" name={k} value={filters[k]} /> : null,
            )}
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Buscar por nombre, @usuario o mensaje"
              className={`${field} py-2`}
            />
          </form>

          <FilterRow label="Estado">
            {ESTADOS.map(([value, label]) => (
              <Chip key={value} href={hrefWith(filters, { estado: value })} active={(filters.estado ?? "") === value}>
                {label}
              </Chip>
            ))}
          </FilterRow>

          <FilterRow label="Fecha">
            {TIEMPOS.map(([value, label]) => (
              <Chip key={value} href={hrefWith(filters, { t: value })} active={(filters.t ?? "") === value}>
                {label}
              </Chip>
            ))}
          </FilterRow>

          {tags?.length ? (
            <FilterRow label="Etiquetas">
              {tags.map((t) => (
                <Chip
                  key={t.id}
                  href={hrefWith(filters, { tag: filters.tag === t.id ? "" : t.id })}
                  active={filters.tag === t.id}
                >
                  {t.name}
                </Chip>
              ))}
            </FilterRow>
          ) : null}

          {bots && bots.length > 1 ? (
            <FilterRow label="Bot">
              <Chip href={hrefWith(filters, { bot: "" })} active={!filters.bot}>
                Todos
              </Chip>
              {bots.map((b) => (
                <Chip key={b.id} href={hrefWith(filters, { bot: b.id })} active={filters.bot === b.id}>
                  {b.name}
                </Chip>
              ))}
            </FilterRow>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations?.length ? (
            <ul className="flex flex-col">
              {conversations.map((c) => {
                const name = customerName(c);
                const paused = isPaused(c.paused_until);
                const convTags = (c.conversation_tags as unknown as { tags: { id: string; name: string } | null }[])
                  .map((ct) => ct.tags)
                  .filter((t): t is { id: string; name: string } => Boolean(t));
                const selected = filters.c === c.id;
                return (
                  <li key={c.id}>
                    <Link
                      href={hrefWith(filters, { c: c.id })}
                      className={`flex gap-3 border-b border-line/60 px-4 py-3.5 transition ${
                        selected ? "bg-lime/[0.07]" : "hover:bg-raised/50"
                      }`}
                    >
                      <Avatar src={c.customer_pic} name={name} size="size-11" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate text-sm ${c.last_sender === "customer" ? "font-semibold" : "font-medium"}`}>
                            {name}
                          </span>
                          <span className="shrink-0 text-xs text-muted">{formatRelative(c.last_message_at, tz)}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span
                            className={`truncate text-xs ${c.last_sender === "customer" ? "text-zinc-200" : "text-muted"}`}
                          >
                            {c.last_sender === "bot" ? "Bot: " : c.last_sender === "owner" ? "Tú: " : ""}
                            {c.last_message_preview}
                          </span>
                          {c.last_sender === "customer" && <span className="ml-auto size-2 shrink-0 rounded-full bg-lime" />}
                        </span>
                        {(paused || convTags.length > 0) && (
                          <span className="mt-1 flex flex-wrap items-center gap-1">
                            {paused && (
                              <span className="rounded-full bg-raised px-2 py-0.5 text-[11px] text-zinc-300">⏸ En pausa</span>
                            )}
                            {convTags.map((t) => (
                              <Tag key={t.id} name={t.name} />
                            ))}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-6 py-14 text-center text-sm text-muted">
              {hasFilters ? "Ninguna conversación coincide con los filtros." : "Aún no hay conversaciones."}
            </p>
          )}
        </div>
      </section>

      <section className={`${filters.c ? "flex" : "hidden lg:flex"} min-w-0 flex-1 flex-col`}>
        {filters.c ? (
          <ConversationDetail id={filters.c} backHref={hrefWith(filters, { c: "" })} tz={tz} allTags={tags ?? []} />
        ) : (
          <div className="m-auto flex max-w-xs flex-col items-center gap-3 p-8 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-raised text-2xl text-lime">💬</span>
            <p className="font-medium">Selecciona una conversación</p>
            <p className="text-sm text-muted">Verás los mensajes, el perfil del cliente y podrás pausar el bot o etiquetarla.</p>
          </div>
        )}
      </section>
    </main>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-2.5 py-1 text-xs transition ${
        active ? "border-lime bg-lime text-ink" : "border-line text-muted hover:border-zinc-600 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
