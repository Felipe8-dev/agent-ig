import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { DataTable, EmptyRows, type Column } from "@/components/data-table";
import { Icon } from "@/components/icons";
import { Pager } from "@/components/pager";
import { RefreshOnce } from "@/components/refresh-once";
import { SearchField, TablePanel } from "@/components/table-panel";
import { Avatar } from "@/components/ui";
import { customerName } from "@/lib/conversations";
import { profileIsStale, syncStaleProfiles } from "@/lib/customer-profiles";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone } from "@/lib/time";
import { ContactOpener } from "./contact-opener";

const SIZES = [15, 50, 100] as const;

function href(q: string, size: number, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (size !== SIZES[0]) params.set("n", String(size));
  if (page > 1) params.set("p", String(page));
  const qs = params.toString();
  return `/dashboard/contactos${qs ? `?${qs}` : ""}`;
}

type Contact = {
  id: string;
  name: string;
  username: string | null;
  pic: string | null;
  verified: boolean | null;
  followers: number | null;
  followsYou: boolean | null;
  youFollow: boolean | null;
  tags: { id: string; name: string }[];
  bot: string | null;
  lastAt: string;
};

export default async function ContactsPage(props: PageProps<"/dashboard/contactos">) {
  const sp = await props.searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const requested = Number(typeof sp.n === "string" ? sp.n : SIZES[0]);
  const size = SIZES.find((s) => s === requested) ?? SIZES[0];
  const page = Math.max(1, Math.floor(Number(typeof sp.p === "string" ? sp.p : 1)) || 1);
  const from = (page - 1) * size;

  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);

  let query = supabase
    .from("conversations")
    .select(
      "id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_follows_you, you_follow_customer, customer_verified, last_message_at, profile_fetched_at, bots(name), conversation_tags(tags(id, name))",
      { count: "exact" },
    )
    .order("last_message_at", { ascending: false })
    .range(from, from + size - 1);
  if (q) {
    // Characters that would break PostgREST's or() syntax are dropped.
    const clean = q.replace(/[,()*%\\]/g, " ").trim();
    if (clean) query = query.or(`customer_name.ilike.*${clean}*,customer_username.ilike.*${clean}*`);
  }
  const { data, count } = await query;

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  if (page > pages) redirect(href(q, size, pages));

  // People whose Instagram profile was never fetched show up blank: fill them in after the page is sent, and look
  // again in a few seconds.
  const stale = (data ?? []).filter((c) => profileIsStale(c.profile_fetched_at)).map((c) => c.id);
  if (stale.length) after(() => syncStaleProfiles(stale.slice(0, 20)));

  const contacts: Contact[] = (data ?? []).map((c) => ({
    id: c.id,
    name: customerName(c),
    username: c.customer_username,
    pic: c.customer_pic,
    verified: c.customer_verified,
    followers: c.customer_followers,
    followsYou: c.customer_follows_you,
    youFollow: c.you_follow_customer,
    tags: (c.conversation_tags as unknown as { tags: { id: string; name: string } | null }[])
      .map((ct) => ct.tags)
      .filter((t): t is { id: string; name: string } => Boolean(t)),
    bot: (c.bots as unknown as { name: string } | null)?.name ?? null,
    lastAt: c.last_message_at,
  }));

  const columns: Column<Contact>[] = [
    {
      key: "contact",
      header: "Contacto",
      cell: (c) => (
        <ContactOpener id={c.id}>
          <Avatar src={c.pic} name={c.name} size="size-10" />
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5 truncate font-medium">
              {c.name}
              {c.verified && <Icon name="verified" className="size-4 shrink-0 text-sky-400" />}
            </span>
            <span className="truncate text-xs text-muted">{c.username ? `@${c.username}` : "Usuario de Instagram"}</span>
          </span>
        </ContactOpener>
      ),
    },
    {
      key: "followers",
      header: "Seguidores",
      align: "right",
      cell: (c) =>
        c.followers != null ? <span className="tabular-nums">{c.followers.toLocaleString("es")}</span> : <span className="text-muted">—</span>,
    },
    {
      key: "relation",
      header: "Relación",
      cell: (c) =>
        c.followsYou || c.youFollow ? (
          <span className="flex flex-wrap gap-1.5">
            {c.followsYou && <Chip>Te sigue</Chip>}
            {c.youFollow && <Chip>Lo sigues</Chip>}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: "tags",
      header: "Etiquetas",
      cell: (c) =>
        c.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {c.tags.slice(0, 2).map((t) => (
              <Chip key={t.id} lime>
                {t.name}
              </Chip>
            ))}
            {c.tags.length > 2 && <span className="text-xs text-muted">+{c.tags.length - 2}</span>}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: "bot", header: "Bot", from: "md", cell: (c) => <span className="block max-w-40 truncate text-muted">{c.bot ?? "—"}</span> },
    {
      key: "last",
      header: "Último mensaje",
      cell: (c) => <span className="whitespace-nowrap text-muted">{formatRelative(c.lastAt, tz)}</span>,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8 lg:py-10">
      {stale.length > 0 && <RefreshOnce />}
      <TablePanel
        title="Contactos"
        subtitle={`${total.toLocaleString("es")} ${total === 1 ? "persona ha escrito" : "personas han escrito"} a tus bots`}
        search={
          // A GET form: pressing Enter reloads the list filtered; the page size is kept.
          <form action="/dashboard/contactos" role="search">
            {size !== SIZES[0] && <input type="hidden" name="n" value={size} />}
            <SearchField name="q" defaultValue={q} aria-label="Buscar contacto" placeholder="Buscar por nombre o @usuario" />
          </form>
        }
        footer={<Pager sizes={SIZES} size={size} page={page} total={total} shown={contacts.length} href={(s, p) => href(q, s, p)} />}
      >
        <DataTable
          columns={columns}
          rows={contacts}
          rowKey={(c) => c.id}
          minWidth={760}
          actions={(c) => (
            <Link
              href={`/dashboard/conversaciones?c=${c.id}`}
              aria-label={`Abrir la conversación con ${c.name}`}
              title="Abrir conversación"
              className="inline-grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
            >
              <Icon name="chat" className="size-4" />
            </Link>
          )}
          empty={
            <EmptyRows
              title={q ? "Ningún contacto coincide" : "Aún no tienes contactos"}
              hint={q ? "Prueba con otro nombre o @usuario." : "Cuando alguien escriba a tu cuenta de Instagram aparecerá aquí."}
            />
          }
        />
      </TablePanel>
    </main>
  );
}

function Chip({ children, lime }: { children: React.ReactNode; lime?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs ${
        lime ? "bg-lime/15 font-medium text-limetext" : "bg-raised text-zinc-200"
      }`}
    >
      {children}
    </span>
  );
}
