import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";
import { Pager } from "@/components/pager";
import { Avatar, field } from "@/components/ui";
import { customerName } from "@/lib/conversations";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone } from "@/lib/time";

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

  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);

  let query = supabase
    .from("conversations")
    .select(
      "id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_follows_you, you_follow_customer, customer_verified, last_message_at, bots(name), conversation_tags(tags(id, name))",
      { count: "exact" },
    )
    .order("last_message_at", { ascending: false })
    .range(from, from + size - 1);
  if (q) {
    // Characters that would break PostgREST's or() syntax are dropped.
    const clean = q.replace(/[,()*%\\]/g, " ").trim();
    if (clean) query = query.or(`customer_name.ilike.*${clean}*,customer_username.ilike.*${clean}*`);
  }
  const { data: contacts, count } = await query;

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  if (page > pages) redirect(href(q, size, pages));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 lg:px-8 lg:py-10">
      <form action="/dashboard/contactos" role="search" className="relative w-full max-w-[17rem]">
        {size !== SIZES[0] && <input type="hidden" name="n" value={size} />}
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          name="q"
          defaultValue={q}
          aria-label="Buscar contacto"
          placeholder="Buscar por nombre o @usuario"
          className={`${field} truncate py-2 pl-9`}
        />
      </form>

      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
          <h1 className="text-2xl font-semibold">Contactos</h1>
          <p className="text-sm text-muted">
            {total.toLocaleString("es")} {total === 1 ? "persona ha escrito" : "personas han escrito"} a tus bots
          </p>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="px-6 py-3 font-medium">Contacto</th>
                <th className="px-3 py-3 text-right font-medium">Seguidores</th>
                <th className="px-3 py-3 font-medium">Relación</th>
                <th className="px-3 py-3 font-medium">Etiquetas</th>
                <th className="px-3 py-3 font-medium">Bot</th>
                <th className="px-3 py-3 font-medium">Último mensaje</th>
                <th className="w-12 py-3 pr-4">
                  <span className="sr-only">Abrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {contacts?.map((c) => {
                const name = customerName(c);
                const tags = (c.conversation_tags as unknown as { tags: { id: string; name: string } | null }[])
                  .map((ct) => ct.tags)
                  .filter((t): t is { id: string; name: string } => Boolean(t));
                const bot = (c.bots as unknown as { name: string } | null)?.name;
                return (
                  <tr key={c.id} className="border-b border-line transition last:border-b-0 hover:bg-raised/50">
                    <td className="px-6 py-3">
                      <Link href={`/dashboard/contactos/${c.id}`} className="flex items-center gap-3 hover:text-limetext">
                        <Avatar src={c.customer_pic} name={name} size="size-10" />
                        <span className="flex min-w-0 flex-col">
                          <span className="flex items-center gap-1.5 truncate font-medium">
                            {name}
                            {c.customer_verified && <Icon name="verified" className="size-4 shrink-0 text-sky-400" />}
                            <NavPending to={`/dashboard/contactos/${c.id}`} />
                          </span>
                          <span className="truncate text-xs text-muted">
                            {c.customer_username ? `@${c.customer_username}` : "Usuario de Instagram"}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {c.customer_followers != null ? c.customer_followers.toLocaleString("es") : <span className="text-muted">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex flex-wrap gap-1.5">
                        {c.customer_follows_you && <Chip>Te sigue</Chip>}
                        {c.you_follow_customer && <Chip>Lo sigues</Chip>}
                        {!c.customer_follows_you && !c.you_follow_customer && <span className="text-muted">—</span>}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {tags.length > 0 ? (
                        <span className="flex flex-wrap gap-1.5">
                          {tags.slice(0, 2).map((t) => (
                            <Chip key={t.id} lime>
                              {t.name}
                            </Chip>
                          ))}
                          {tags.length > 2 && <span className="text-xs text-muted">+{tags.length - 2}</span>}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="max-w-40 truncate px-3 py-3 text-muted">{bot ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{formatRelative(c.last_message_at, tz)}</td>
                    <td className="py-3 pr-4 text-right">
                      <Link
                        href={`/dashboard/conversaciones?c=${c.id}`}
                        aria-label={`Abrir la conversación con ${name}`}
                        title="Abrir conversación"
                        className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
                      >
                        <Icon name="chat" className="size-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!contacts?.length && (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <p className="font-medium">{q ? "Ningún contacto coincide" : "Aún no tienes contactos"}</p>
                    <p className="mt-1 text-sm text-muted">
                      {q ? "Prueba con otro nombre o @usuario." : "Cuando alguien escriba a tu cuenta de Instagram aparecerá aquí."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Pager sizes={SIZES} size={size} page={page} total={total} shown={contacts?.length ?? 0} href={(s, p) => href(q, s, p)} />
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
