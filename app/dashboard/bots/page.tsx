import Link from "next/link";
import { redirect } from "next/navigation";
import { DataTable, type Column } from "@/components/data-table";
import { BotsIllustration, Icon } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";
import { Pager } from "@/components/pager";
import { TablePanel } from "@/components/table-panel";
import { StatusPill, btnPrimary } from "@/components/ui";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone } from "@/lib/time";
import { RowMenu } from "./row-menu";

const PAGE_SIZES = [15, 50, 100] as const;

function href(size: number, page: number) {
  const params = new URLSearchParams();
  if (size !== PAGE_SIZES[0]) params.set("n", String(size));
  if (page > 1) params.set("p", String(page));
  const qs = params.toString();
  return `/dashboard/bots${qs ? `?${qs}` : ""}`;
}

type BotRow = {
  id: string;
  name: string;
  active: boolean;
  instagram: string | null;
  provider: string;
  model: string;
  conversations: number;
  lastAt: string | null;
};

export default async function BotsPage(props: PageProps<"/dashboard/bots">) {
  const sp = await props.searchParams;
  const requested = Number(typeof sp.n === "string" ? sp.n : PAGE_SIZES[0]);
  const size = PAGE_SIZES.find((s) => s === requested) ?? PAGE_SIZES[0];
  const page = Math.max(1, Math.floor(Number(typeof sp.p === "string" ? sp.p : 1)) || 1);
  const from = (page - 1) * size;

  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);
  const [{ data, count }, { data: accounts }] = await Promise.all([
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

  const bots: BotRow[] = (data ?? []).map((b) => {
    const account = accounts?.find((a) => a.id === b.ig_account_id);
    return {
      id: b.id,
      name: b.name,
      active: b.active,
      instagram: account ? `@${account.username}` : null,
      provider: b.provider,
      model: b.model,
      conversations: (b.conversations as unknown as { count: number }[])[0]?.count ?? 0,
      lastAt: (b.last as unknown as { last_message_at: string }[])[0]?.last_message_at ?? null,
    };
  });

  const columns: Column<BotRow>[] = [
    {
      key: "bot",
      header: "Bot",
      cell: (b) => (
        <Link href={`/dashboard/bot/${b.id}`} className="flex items-center gap-3 font-medium hover:text-limetext">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-limetext ring-1 ring-line">
            {b.name.replace(/^@/, "").slice(0, 1)}
          </span>
          {b.name}
          <NavPending to={`/dashboard/bot/${b.id}`} />
        </Link>
      ),
    },
    { key: "ig", header: "Instagram", cell: (b) => <span className="text-muted">{b.instagram ?? "—"}</span> },
    { key: "state", header: "Estado", cell: (b) => <StatusPill active={b.active} /> },
    {
      key: "model",
      header: "Modelo",
      cell: (b) => (
        <span className="flex flex-col">
          <span>{isProvider(b.provider) ? PROVIDERS[b.provider].label : b.provider}</span>
          <span className="text-xs text-muted">{b.model}</span>
        </span>
      ),
    },
    {
      key: "convs",
      header: "Conversaciones",
      align: "right",
      cell: (b) =>
        b.conversations > 0 ? (
          <Link href={`/dashboard/conversaciones?bot=${b.id}`} className="tabular-nums hover:text-limetext">
            {b.conversations}
          </Link>
        ) : (
          <span className="tabular-nums text-muted">0</span>
        ),
    },
    {
      key: "last",
      header: "Última actividad",
      cell: (b) => <span className="text-muted">{b.lastAt ? formatRelative(b.lastAt, tz) : "—"}</span>,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8 lg:py-10">
      {bots.length > 0 ? (
        <TablePanel
          title="Mis bots"
          subtitle="Cada cuenta de Instagram puede tener un bot activo a la vez."
          action={
            <Link href="/dashboard/bot/nuevo" className={btnPrimary}>
              <Icon name="spark" className="size-4" /> Crear bot
              <NavPending to="/dashboard/bot/nuevo" />
            </Link>
          }
          footer={<Pager sizes={PAGE_SIZES} size={size} page={page} total={total} shown={bots.length} href={href} />}
        >
          <DataTable
            columns={columns}
            rows={bots}
            rowKey={(b) => b.id}
            minWidth={760}
            actions={(b) => <RowMenu botId={b.id} name={b.name} />}
            empty={null}
          />
        </TablePanel>
      ) : (
        <div className="flex flex-col items-center gap-5 py-14 text-center">
          <BotsIllustration />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Aún no tienes bots</h1>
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
