import { redirect } from "next/navigation";
import { after } from "next/server";
import { Pager } from "@/components/pager";
import { RefreshOnce } from "@/components/refresh-once";
import { SearchField, TablePanel } from "@/components/table-panel";
import { customerName, isPaused } from "@/lib/conversations";
import { profileIsStale, syncStaleProfiles } from "@/lib/customer-profiles";
import { isDemoUser } from "@/lib/demo";
import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary } from "@/lib/tags";
import { formatRelative, getTimeZone } from "@/lib/time";
import { ContactsTable, type ContactRow } from "./contacts-table";

const SIZES = [15, 50, 100] as const;

function href(q: string, size: number, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (size !== SIZES[0]) params.set("n", String(size));
  if (page > 1) params.set("p", String(page));
  const qs = params.toString();
  return `/dashboard/contactos${qs ? `?${qs}` : ""}`;
}

export default async function ContactsPage(props: PageProps<"/dashboard/contactos">) {
  const sp = await props.searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const requested = Number(typeof sp.n === "string" ? sp.n : SIZES[0]);
  const size = SIZES.find((s) => s === requested) ?? SIZES[0];
  const page = Math.max(1, Math.floor(Number(typeof sp.p === "string" ? sp.p : 1)) || 1);
  const from = (page - 1) * size;

  const [{ supabase, user }, tz] = await Promise.all([requireUser(), getTimeZone()]);

  let query = supabase
    .from("conversations")
    .select(
      "id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_verified, last_message_at, last_sender, paused_until, profile_fetched_at, conversation_tags(tags(id, name))",
      { count: "exact" },
    )
    .order("last_message_at", { ascending: false })
    .range(from, from + size - 1);
  if (q) {
    // Characters that would break PostgREST's or() syntax are dropped.
    const clean = q.replace(/[,()*%\\]/g, " ").trim();
    if (clean) query = query.or(`customer_name.ilike.*${clean}*,customer_username.ilike.*${clean}*`);
  }
  const [{ data, count }, library] = await Promise.all([query, loadTagLibrary(supabase)]);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  if (page > pages) redirect(href(q, size, pages));

  // People whose Instagram profile was never fetched show up blank: fill them in after the page is sent, and look
  // again in a few seconds.
  const stale = (data ?? []).filter((c) => profileIsStale(c.profile_fetched_at)).map((c) => c.id);
  if (stale.length) after(() => syncStaleProfiles(stale.slice(0, 20)));

  const rows: ContactRow[] = (data ?? []).map((c) => ({
    id: c.id,
    name: customerName(c),
    username: c.customer_username,
    pic: c.customer_pic,
    verified: Boolean(c.customer_verified),
    followers: c.customer_followers,
    tags: (c.conversation_tags as unknown as { tags: { id: string; name: string } | null }[])
      .map((ct) => ct.tags)
      .filter((t): t is { id: string; name: string } => Boolean(t)),
    status: isPaused(c.paused_until) ? "paused" : c.last_sender === "customer" ? "waiting" : "answered",
    lastLabel: formatRelative(c.last_message_at, tz),
  }));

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
        footer={<Pager sizes={SIZES} size={size} page={page} total={total} shown={rows.length} href={(s, p) => href(q, s, p)} />}
      >
        <ContactsTable rows={rows} tags={library.tags} folders={library.folders} search={Boolean(q)} demo={isDemoUser(user)} />
      </TablePanel>
    </main>
  );
}
