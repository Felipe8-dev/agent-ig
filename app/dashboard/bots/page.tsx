import Link from "next/link";
import { BotsIllustration, Icon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { LinkSpinner } from "@/components/link-spinner";
import { StatusPill, btnPrimary } from "@/components/ui";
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-3 pr-4 font-normal">Bot</th>
                <th className="px-4 py-3 font-normal">Instagram</th>
                <th className="px-4 py-3 font-normal">Estado</th>
                <th className="px-4 py-3 font-normal">Modelo</th>
                <th className="px-4 py-3 text-right font-normal">Conversaciones</th>
                <th className="px-4 py-3 font-normal">Última actividad</th>
                <th className="py-3 pl-4" />
              </tr>
            </thead>
            <tbody>
              {bots.map((b) => {
                const account = accounts?.find((a) => a.id === b.ig_account_id);
                const count = (b.conversations as unknown as { count: number }[])[0]?.count ?? 0;
                const last = (b.last as unknown as { last_message_at: string }[])[0]?.last_message_at;
                return (
                  <tr key={b.id} className="border-b border-line/60 transition hover:bg-raised/40">
                    <td className="py-3.5 pr-4">
                      <Link href={`/dashboard/bot/${b.id}`} className="flex items-center gap-3 font-medium hover:text-limetext">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-limetext ring-1 ring-line">
                          {b.name.replace(/^@/, "").slice(0, 1)}
                        </span>
                        {b.name}
                        <LinkSpinner reserve={false} />
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-muted">{account ? `@${account.username}` : "—"}</td>
                    <td className="px-4 py-3.5">
                      <StatusPill active={b.active} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="flex flex-col">
                        <span>{isProvider(b.provider) ? PROVIDERS[b.provider].label : b.provider}</span>
                        <span className="text-xs text-muted">{b.model}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {count > 0 ? (
                        <Link href={`/dashboard/conversaciones?bot=${b.id}`} className="hover:text-limetext">
                          {count}
                        </Link>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-muted">{last ? formatRelative(last, tz) : "—"}</td>
                    <td className="py-3.5 pl-4 text-right">
                      <Link
                        href={`/dashboard/bot/${b.id}`}
                        className="inline-flex items-center gap-1 text-sm text-muted transition hover:text-white"
                      >
                        Configurar <Icon name="chevronRight" className="size-3.5" />
                        <LinkSpinner reserve={false} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
