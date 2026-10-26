import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { Icon, InboxIllustration } from "@/components/icons";
import { Avatar, btnSecondary, field } from "@/components/ui";
import { customerName, isPaused } from "@/lib/conversations";
import { profileIsStale, syncStaleProfiles } from "@/lib/customer-profiles";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone, hoursAgo, startOfDay } from "@/lib/time";
import { AutoRefresh } from "./auto-refresh";
import { ConversationDetail } from "./detail";
import { FilterBar, type FilterGroup } from "./filter-bar";
import { InboxShell, ListBusy } from "./inbox-shell";
import { LinkSpinner } from "@/components/link-spinner";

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
  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);

  // Tags are deliberately not selected here: they live in the customer's profile panel, not in the list rows.
  let query = supabase
    .from("conversations")
    .select(
      "id, ig_sender_id, customer_name, customer_username, customer_pic, last_sender, last_message_preview, last_message_at, paused_until, profile_fetched_at",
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

  const groups: FilterGroup[] = [
    {
      key: "estado",
      label: "Estado",
      icon: "chat",
      options: ESTADOS.map(([value, label]) => ({
        label,
        href: hrefWith(filters, { estado: value }),
        active: (filters.estado ?? "") === value,
      })),
    },
    {
      key: "t",
      label: "Fecha",
      icon: "calendar",
      options: TIEMPOS.map(([value, label]) => ({
        label,
        href: hrefWith(filters, { t: value }),
        active: (filters.t ?? "") === value,
      })),
    },
    {
      key: "tag",
      label: "Etiqueta",
      icon: "tag",
      searchable: true,
      empty: "Aún no hay etiquetas. Créalas desde la ficha de una conversación.",
      options: (tags ?? []).map((t) => ({
        label: t.name,
        href: hrefWith(filters, { tag: filters.tag === t.id ? "" : t.id }),
        active: filters.tag === t.id,
      })),
    },
    ...(bots && bots.length > 1
      ? [
          {
            key: "bot",
            label: "Bot",
            icon: "bot" as const,
            options: [
              { label: "Todos", href: hrefWith(filters, { bot: "" }), active: !filters.bot },
              ...bots.map((b) => ({
                label: b.name,
                href: hrefWith(filters, { bot: b.id }),
                active: filters.bot === b.id,
              })),
            ],
          },
        ]
      : []),
  ];

  const filterBar = (className: string) => (
    <FilterBar
      className={className}
      groups={groups}
      quick={{
        label: "Sin responder",
        href: hrefWith(filters, { estado: filters.estado === "pendiente" ? "" : "pendiente" }),
        active: filters.estado === "pendiente",
      }}
      clearAllHref={hrefWith({ c: filters.c }, {})}
    />
  );

  return (
    <InboxShell className="flex min-h-0 flex-1 lg:sticky lg:top-0 lg:h-screen lg:flex-none lg:overflow-hidden">
      <AutoRefresh />
      <section
        className={`${filters.c ? "hidden lg:flex" : "flex"} min-h-0 w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0`}
      >
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <h1 className="text-2xl font-semibold">Conversaciones</h1>

          <form action="/dashboard/conversaciones" role="search" className="relative">
            {(["t", "estado", "tag", "bot"] as const).map((k) =>
              filters[k] ? <input key={k} type="hidden" name={k} value={filters[k]} /> : null,
            )}
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={filters.q}
              aria-label="Buscar conversaciones"
              placeholder="Buscar por nombre, @usuario o mensaje"
              className={`${field} py-2 pl-9`}
            />
          </form>

          {/* On a phone there is one column at a time, so the filters live with the list. */}
          <div className="lg:hidden">{filterBar("")}</div>
        </div>

        <ListBusy className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {conversations?.length ? (
            <ul className="flex flex-col">
              {conversations.map((c) => {
                const name = customerName(c);
                const paused = isPaused(c.paused_until);
                const waiting = c.last_sender === "customer";
                const selected = filters.c === c.id;
                return (
                  <li key={c.id}>
                    <Link
                      href={hrefWith(filters, { c: c.id })}
                      aria-current={selected ? "true" : undefined}
                      className={`flex gap-3 border-b border-line/60 px-4 py-3.5 transition ${
                        selected ? "bg-raised" : "hover:bg-raised/50"
                      }`}
                    >
                      <Avatar src={c.customer_pic} name={name} size="size-11" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate text-sm ${waiting ? "font-semibold" : "font-medium"}`}>{name}</span>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-muted">
                            {paused && (
                              <span title="Bot en pausa" className="inline-flex">
                                <Icon name="pause" className="size-3" />
                                <span className="sr-only">Bot en pausa</span>
                              </span>
                            )}
                            {formatRelative(c.last_message_at, tz)}
                            <LinkSpinner className="size-3" />
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span className={`truncate text-sm ${waiting ? "text-zinc-200" : "text-muted"}`}>
                            {c.last_sender === "bot" ? "Bot: " : c.last_sender === "owner" ? "Tú: " : ""}
                            {c.last_message_preview}
                          </span>
                          {waiting && (
                            <span
                              className="ml-auto size-2 shrink-0 rounded-full bg-lime"
                              role="img"
                              aria-label="Sin responder"
                            />
                          )}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
              <InboxIllustration />
              <div className="flex flex-col gap-1">
                <p className="font-medium">{hasFilters ? "Nada coincide con esos filtros" : "Aún no hay conversaciones"}</p>
                <p className="text-sm text-muted">
                  {hasFilters
                    ? "Prueba con otra combinación o quita algún filtro."
                    : "Cuando un cliente te escriba por Instagram, su chat aparecerá aquí."}
                </p>
              </div>
              {hasFilters && (
                <Link href={hrefWith({ c: filters.c }, {})} className={btnSecondary}>
                  Quitar filtros
                </Link>
              )}
            </div>
          )}
        </ListBusy>
      </section>

      <section className={`${filters.c ? "flex" : "hidden lg:flex"} min-h-0 min-w-0 flex-1 flex-col`}>
        {/* On desktop the filters start where the list panel ends. */}
        <div className="hidden lg:block">{filterBar("border-b border-line bg-ink px-4 py-2.5")}</div>
        {filters.c ? (
          <Suspense key={filters.c} fallback={<DetailSkeleton />}>
            <ConversationDetail id={filters.c} backHref={hrefWith(filters, { c: "" })} tz={tz} allTags={tags ?? []} />
          </Suspense>
        ) : (
          <div className="m-auto flex max-w-xs flex-col items-center gap-4 p-8 text-center">
            <InboxIllustration />
            <div className="flex flex-col gap-1">
              <p className="font-medium">Selecciona una conversación</p>
              <p className="text-sm text-muted">
                Verás los mensajes, el perfil del cliente y podrás pausar el bot o etiquetarla.
              </p>
            </div>
          </div>
        )}
      </section>
    </InboxShell>
  );
}

// Shown the moment a chat is picked, while its messages load.
function DetailSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="size-10 animate-pulse rounded-full bg-raised" />
        <span className="h-4 w-40 animate-pulse rounded bg-raised" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 px-4 py-5">
        <span className="h-9 w-2/5 animate-pulse self-start rounded-2xl bg-raised" />
        <span className="h-9 w-1/3 animate-pulse self-end rounded-2xl bg-raised" />
        <span className="h-9 w-1/2 animate-pulse self-start rounded-2xl bg-raised" />
      </div>
    </div>
  );
}
