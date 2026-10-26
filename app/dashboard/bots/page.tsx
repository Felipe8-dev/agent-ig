import Link from "next/link";
import { redirect } from "next/navigation";
import { BotsIllustration, Icon } from "@/components/icons";
import { LinkSpinner } from "@/components/link-spinner";
import { SubmitButton } from "@/components/submit-button";
import { StatusPill, btnPrimary } from "@/components/ui";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone } from "@/lib/time";
import { createBot } from "../actions";
import { RowMenu } from "./row-menu";

const PAGE_SIZES = [15, 50, 100] as const;

function href(size: number, page: number) {
  const params = new URLSearchParams();
  if (size !== PAGE_SIZES[0]) params.set("n", String(size));
  if (page > 1) params.set("p", String(page));
  const qs = params.toString();
  return `/dashboard/bots${qs ? `?${qs}` : ""}`;
}

export default async function BotsPage(props: PageProps<"/dashboard/bots">) {
  const sp = await props.searchParams;
  const requested = Number(typeof sp.n === "string" ? sp.n : PAGE_SIZES[0]);
  const size = PAGE_SIZES.find((s) => s === requested) ?? PAGE_SIZES[0];
  const page = Math.max(1, Math.floor(Number(typeof sp.p === "string" ? sp.p : 1)) || 1);
  const from = (page - 1) * size;

  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);
  const [{ data: bots, count }, { data: accounts }] = await Promise.all([
    supabase
      .from("bots")
      .select(
        "id, name, active, provider, model, ig_account_id, created_at, conversations(count), last:conversations(last_message_at)",
        { count: "exact" },
      )
      .order("last_message_at", { referencedTable: "last", ascending: false })
      .limit(1, { referencedTable: "last" })
      .order("created_at")
      .range(from, from + size - 1),
    supabase.from("ig_accounts").select("id, username"),
  ]);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  // A page past the end (a bot was deleted, or an old link) lands on the last one.
  if (page > pages) redirect(href(size, pages));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">Mis bots</h1>
          <p className="text-muted">Cada cuenta de Instagram puede tener un bot activo a la vez.</p>
        </div>
        <form action={createBot}>
          <SubmitButton className={btnPrimary}>
            <Icon name="spark" className="size-4" /> Crear bot
          </SubmitButton>
        </form>
      </header>

      {bots?.length ? (
        <div className="flex flex-col gap-4">
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-zinc-300">
                <tr className="border-b border-line bg-raised">
                  <th className="px-4 py-3 font-medium">Bot</th>
                  <th className="border-l border-line/60 px-4 py-3 font-medium">Instagram</th>
                  <th className="border-l border-line/60 px-4 py-3 font-medium">Estado</th>
                  <th className="border-l border-line/60 px-4 py-3 font-medium">Modelo</th>
                  <th className="border-l border-line/60 px-4 py-3 text-right font-medium">Conversaciones</th>
                  <th className="border-l border-line/60 px-4 py-3 font-medium">Última actividad</th>
                  <th className="w-14 border-l border-line/60 px-3 py-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {bots.map((b) => {
                  const account = accounts?.find((a) => a.id === b.ig_account_id);
                  const convs = (b.conversations as unknown as { count: number }[])[0]?.count ?? 0;
                  const last = (b.last as unknown as { last_message_at: string }[])[0]?.last_message_at;
                  return (
                    <tr key={b.id} className="border-b border-line transition last:border-b-0 hover:bg-raised/50">
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/bot/${b.id}`} className="flex items-center gap-3 font-medium hover:text-limetext">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-limetext ring-1 ring-line">
                            {b.name.replace(/^@/, "").slice(0, 1)}
                          </span>
                          {b.name}
                          <LinkSpinner reserve={false} />
                        </Link>
                      </td>
                      <td className="border-l border-line/60 px-4 py-3 text-muted">{account ? `@${account.username}` : "—"}</td>
                      <td className="border-l border-line/60 px-4 py-3">
                        <StatusPill active={b.active} />
                      </td>
                      <td className="border-l border-line/60 px-4 py-3">
                        <span className="flex flex-col">
                          <span>{isProvider(b.provider) ? PROVIDERS[b.provider].label : b.provider}</span>
                          <span className="text-xs text-muted">{b.model}</span>
                        </span>
                      </td>
                      <td className="border-l border-line/60 px-4 py-3 text-right tabular-nums">
                        {convs > 0 ? (
                          <Link href={`/dashboard/conversaciones?bot=${b.id}`} className="hover:text-limetext">
                            {convs}
                          </Link>
                        ) : (
                          <span className="text-muted">0</span>
                        )}
                      </td>
                      <td className="border-l border-line/60 px-4 py-3 text-muted">{last ? formatRelative(last, tz) : "—"}</td>
                      <td className="border-l border-line/60 px-3 py-3 text-right">
                        <RowMenu botId={b.id} name={b.name} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <nav aria-label="Paginación" className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-muted">
              <span>Mostrar</span>
              <div role="group" aria-label="Bots por página" className="flex gap-1">
                {PAGE_SIZES.map((s) => (
                  <Link
                    key={s}
                    href={href(s, 1)}
                    aria-current={s === size ? "true" : undefined}
                    className={`grid h-8 min-w-10 place-items-center rounded-lg px-2.5 tabular-nums transition ${
                      s === size ? "bg-raised font-medium text-white" : "hover:bg-raised/60 hover:text-white"
                    }`}
                  >
                    {s}
                  </Link>
                ))}
              </div>
              <span className="tabular-nums">
                {from + 1}–{from + bots.length} de {total}
              </span>
            </div>

            {pages > 1 && (
              <div className="flex items-center gap-2">
                <PageLink to={page - 1} size={size} disabled={page <= 1} label="Anterior" icon="arrowLeft" />
                <span className="px-2 tabular-nums text-muted">
                  Página {page} de {pages}
                </span>
                <PageLink to={page + 1} size={size} disabled={page >= pages} label="Siguiente" icon="arrowRight" end />
              </div>
            )}
          </nav>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 py-14 text-center">
          <BotsIllustration />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">Aún no tienes bots</p>
            <p className="text-sm text-muted">Te guiamos en 4 pasos para crear el primero.</p>
          </div>
          <Link href="/dashboard/empezar" className={btnPrimary}>
            Crear mi primer bot
          </Link>
        </div>
      )}
    </main>
  );
}

function PageLink({
  to,
  size,
  disabled,
  label,
  icon,
  end,
}: {
  to: number;
  size: number;
  disabled: boolean;
  label: string;
  icon: "arrowLeft" | "arrowRight";
  end?: boolean;
}) {
  const cls = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 transition";
  const content = (
    <>
      {!end && <Icon name={icon} className="size-3.5" />}
      {label}
      {end && <Icon name={icon} className="size-3.5" />}
    </>
  );
  if (disabled) {
    return (
      <span aria-disabled className={`${cls} cursor-not-allowed text-zinc-600`}>
        {content}
      </span>
    );
  }
  return (
    <Link href={href(size, to)} className={`${cls} text-white hover:bg-raised`}>
      {content}
      <LinkSpinner reserve={false} className="size-3.5" />
    </Link>
  );
}
