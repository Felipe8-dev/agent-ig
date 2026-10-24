import Link from "next/link";
import { Avatar, InstagramIcon, btnPrimary, btnSecondary, card } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { customerName } from "@/lib/conversations";
import { getTimeZone, formatRelative, startOfDay } from "@/lib/time";
import { disconnectInstagram } from "./actions";
import { IgAvatar } from "./ig-avatar";

const igStatusMessages: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "Instagram conectado.", ok: true },
  taken: { text: "Esa cuenta de Instagram ya está conectada a otro usuario.", ok: false },
  not_business: {
    text: "Esa cuenta no es de Empresa. En Instagram ve a Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional → Empresa, y vuelve a conectarla.",
    ok: false,
  },
  error: { text: "No se pudo conectar Instagram. Intenta de nuevo.", ok: false },
};

export default async function Dashboard(props: PageProps<"/dashboard">) {
  const { ig } = await props.searchParams;
  const { supabase, user } = await requireUser();

  const tz = await getTimeZone();
  const [{ data: accounts }, { data: bots }, { count: todayCount }, { count: pendingCount }, { count: pausedCount }, { data: recent }] =
    await Promise.all([
      supabase.from("ig_accounts").select("id, username, needs_reconnect").order("created_at"),
      supabase.from("bots").select("id, active").order("created_at"),
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .gte("last_message_at", startOfDay(tz).toISOString()),
      supabase.from("conversations").select("id", { count: "exact", head: true }).eq("last_sender", "customer"),
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .gt("paused_until", new Date().toISOString()),
      supabase
        .from("conversations")
        .select("id, ig_sender_id, customer_name, customer_username, customer_pic, last_sender, last_message_preview, last_message_at")
        .order("last_message_at", { ascending: false })
        .limit(6),
    ]);
  const status = typeof ig === "string" ? igStatusMessages[ig] : undefined;
  const activeCount = bots?.filter((b) => b.active).length ?? 0;
  const firstName = (user.email ?? "").split("@")[0];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Hola, {firstName} 👋</h1>
          <p className="text-muted">Administra tus bots y tu cuenta de Instagram.</p>
        </div>
        <Link href="/dashboard/conversaciones" className={btnPrimary}>
          Ver conversaciones
        </Link>
      </header>

      {status && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            status.ok ? "border-lime/30 bg-lime/10 text-lime" : "border-red-900/60 bg-red-950/40 text-red-300"
          }`}
        >
          {status.text}
        </p>
      )}

      {user.app_metadata?.has_password !== true && (
        <Link
          href="/dashboard/cuenta"
          className="flex flex-col justify-between gap-2 rounded-xl border border-lime/30 bg-lime/5 px-4 py-3 text-sm sm:flex-row sm:items-center"
        >
          <span>Crea una contraseña para entrar la próxima vez sin esperar un correo.</span>
          <span className="font-medium text-lime">Crear ahora →</span>
        </Link>
      )}

      {activeCount === 0 && (
        <Link
          href="/dashboard/empezar"
          className="group flex flex-col justify-between gap-4 rounded-2xl bg-lime p-6 text-ink sm:flex-row sm:items-center"
        >
          <span className="flex flex-col gap-1">
            <span className="text-lg font-semibold">
              {accounts?.length ? "Termina de configurar tu bot" : "Configura tu bot en 4 pasos"}
            </span>
            <span className="text-sm text-ink/70">
              Conecta Instagram, cuéntale de tu negocio, pruébalo y actívalo. Toma unos 5 minutos.
            </span>
          </span>
          <span className="shrink-0 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-lime transition group-hover:bg-zinc-800">
            {accounts?.length ? "Continuar →" : "Empezar →"}
          </span>
        </Link>
      )}

      {accounts?.some((a) => a.needs_reconnect) && (
        <a
          href="/api/instagram/connect"
          className="flex flex-col justify-between gap-2 rounded-xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300 sm:flex-row sm:items-center"
        >
          <span>
            Instagram desconectó{" "}
            {accounts
              .filter((a) => a.needs_reconnect)
              .map((a) => `@${a.username}`)
              .join(", ")}
            . Tu bot no puede responder hasta que la vuelvas a conectar.
          </span>
          <span className="font-medium text-white">Reconectar →</span>
        </a>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Bots activos" value={`${activeCount}/${bots?.length ?? 0}`} href="/dashboard/bots" />
        <Stat label="Conversaciones hoy" value={String(todayCount ?? 0)} href="/dashboard/conversaciones?t=hoy" />
        <Stat
          label="Sin responder"
          value={String(pendingCount ?? 0)}
          href="/dashboard/conversaciones?estado=pendiente"
          highlight={Boolean(pendingCount)}
        />
        <Stat label="En pausa" value={String(pausedCount ?? 0)} href="/dashboard/conversaciones?estado=pausada" />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className={`${card} flex flex-col`}>
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-semibold">Conversaciones recientes</h2>
            <Link href="/dashboard/conversaciones" className="text-sm text-muted hover:text-lime">
              Ver todas →
            </Link>
          </div>
          {recent?.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {recent.map((c) => {
                const name = customerName(c);
                return (
                  <li key={c.id}>
                    <Link
                      href={`/dashboard/conversaciones?c=${c.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition hover:bg-raised/50"
                    >
                      <Avatar src={c.customer_pic} name={name} size="size-9" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">{name}</span>
                        <span className="truncate text-xs text-muted">
                          {c.last_sender === "bot" ? "Bot: " : c.last_sender === "owner" ? "Tú: " : ""}
                          {c.last_message_preview}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-xs text-muted">{formatRelative(c.last_message_at, tz)}</span>
                        {c.last_sender === "customer" && <span className="size-2 rounded-full bg-lime" />}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">
              Aún no hay conversaciones. Aparecerán aquí cuando tus clientes te escriban.
            </p>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <div className={`${card} flex flex-col gap-4 p-5`}>
            {accounts?.length ? (
              <>
                <ul className="flex flex-col gap-3">
                  {accounts.map((a) => (
                    <li key={a.id} className="flex items-center gap-3">
                      <IgAvatar userId={user.id} accountId={a.id} username={a.username} size="size-12" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <a
                          href={`https://instagram.com/${a.username}`}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-semibold hover:text-lime"
                        >
                          @{a.username}
                        </a>
                        {a.needs_reconnect ? (
                          <a href="/api/instagram/connect" className="flex items-center gap-1.5 text-xs text-red-400 hover:underline">
                            <span className="size-1.5 rounded-full bg-red-400" /> Reconectar
                          </a>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-lime">
                            <span className="size-1.5 rounded-full bg-lime" /> Conectada
                          </span>
                        )}
                      </div>
                      <form action={disconnectInstagram.bind(null, a.id)}>
                        <button className="text-xs text-zinc-500 hover:text-red-400">Desconectar</button>
                      </form>
                    </li>
                  ))}
                </ul>
                <a href="/api/instagram/connect" className={`${btnSecondary} w-full`}>
                  Conectar otra cuenta
                </a>
              </>
            ) : (
              <>
                <span className="grid size-12 place-items-center rounded-2xl bg-raised text-lime">
                  <InstagramIcon className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-semibold">Conecta tu cuenta</p>
                  <p className="text-sm text-muted">
                    Necesitas una cuenta de Instagram de tipo <span className="text-white">Empresa</span> para que el bot
                    pueda responder tus DMs.
                  </p>
                </div>
                <a href="/api/instagram/connect" className={`${btnPrimary} w-full`}>
                  <InstagramIcon className="size-4" /> Conectar Instagram
                </a>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: string; href: string; highlight?: boolean }) {
  return (
    <Link href={href} className={`${card} flex flex-col gap-1 p-5 transition hover:border-lime/50`}>
      <span className="text-sm text-muted">{label}</span>
      <span className={`text-3xl font-semibold tracking-tight ${highlight ? "text-lime" : ""}`}>{value}</span>
    </Link>
  );
}
