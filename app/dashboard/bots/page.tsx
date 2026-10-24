import Link from "next/link";
import { StatusPill, btnPrimary, card } from "@/components/ui";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { formatRelative, getTimeZone } from "@/lib/time";
import { createBot } from "../actions";

export default async function BotsPage() {
  const { supabase } = await requireUser();
  const tz = await getTimeZone();
  const [{ data: bots }, { data: accounts }] = await Promise.all([
    supabase
      .from("bots")
      .select("id, name, active, provider, model, ig_account_id, created_at, conversations(count), last:conversations(last_message_at)")
      .order("last_message_at", { referencedTable: "last", ascending: false })
      .limit(1, { referencedTable: "last" })
      .order("created_at"),
    supabase.from("ig_accounts").select("id, username"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Mis bots</h1>
          <p className="text-muted">Cada cuenta de Instagram puede tener un bot activo a la vez.</p>
        </div>
        <form action={createBot}>
          <button className={btnPrimary}>
            <span className="text-lg leading-none">+</span> Crear bot
          </button>
        </form>
      </header>

      {bots?.length ? (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Bot</th>
                <th className="px-5 py-3 font-medium">Instagram</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">Modelo</th>
                <th className="px-5 py-3 text-right font-medium">Conversaciones</th>
                <th className="px-5 py-3 font-medium">Última actividad</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bots.map((b) => {
                const account = accounts?.find((a) => a.id === b.ig_account_id);
                const count = (b.conversations as unknown as { count: number }[])[0]?.count ?? 0;
                const last = (b.last as unknown as { last_message_at: string }[])[0]?.last_message_at;
                return (
                  <tr key={b.id} className="transition hover:bg-raised/40">
                    <td className="px-5 py-3.5">
                      <Link href={`/dashboard/bot/${b.id}`} className="flex items-center gap-3 font-medium hover:text-lime">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-raised font-semibold uppercase text-lime">
                          {b.name.replace(/^@/, "").slice(0, 1)}
                        </span>
                        {b.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-muted">{account ? `@${account.username}` : "Sin cuenta"}</td>
                    <td className="px-5 py-3.5">
                      <StatusPill active={b.active} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="flex flex-col">
                        <span>{isProvider(b.provider) ? PROVIDERS[b.provider].label : b.provider}</span>
                        <span className="font-mono text-xs text-zinc-500">{b.model}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      {count > 0 ? (
                        <Link href={`/dashboard/conversaciones?bot=${b.id}`} className="hover:text-lime">
                          {count}
                        </Link>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-muted">{last ? formatRelative(last, tz) : "—"}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/dashboard/bot/${b.id}`}
                        className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium hover:border-lime/60 hover:text-lime"
                      >
                        Configurar
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={`${card} flex flex-col items-center gap-4 border-dashed px-6 py-14 text-center`}>
          <p className="font-semibold">Aún no tienes bots</p>
          <p className="text-sm text-muted">Te guiamos en 4 pasos para crear el primero.</p>
          <Link href="/dashboard/empezar" className={btnPrimary}>
            Crear mi primer bot
          </Link>
        </div>
      )}
    </main>
  );
}
