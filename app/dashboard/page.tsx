import Link from "next/link";
import { BotBars, RhythmCard, SplitCard, TrendCard } from "@/components/charts";
import { ChartsIllustration, Icon, type IconName } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";
import { btnPrimary } from "@/components/ui";
import { isDemoUser } from "@/lib/demo";
import { requireUser } from "@/lib/supabase/server";
import { ACTIVITY_DAYS, buildActivity } from "@/lib/activity";
import { getTimeZone, startOfDay } from "@/lib/time";

export default async function Dashboard() {
  const { supabase, user } = await requireUser();

  const tz = await getTimeZone();
  const [
    { data: accounts },
    { data: bots },
    { count: todayCount },
    { count: pendingCount },
    { count: pausedCount },
    { count: totalCount },
    { data: messageRows },
  ] =
    await Promise.all([
      supabase.from("ig_accounts").select("id, username, needs_reconnect").order("created_at"),
      supabase.from("bots").select("id, name, active, conversations(count)").order("created_at"),
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .gte("last_message_at", startOfDay(tz).toISOString()),
      supabase.from("conversations").select("id", { count: "exact", head: true }).eq("last_sender", "customer"),
      supabase
        .from("conversations")
        .select("id", { count: "exact", head: true })
        .gt("paused_until", new Date().toISOString()),
      supabase.from("conversations").select("id", { count: "exact", head: true }),
      // Two months of messages, only the columns the charts need.
      supabase
        .from("messages")
        .select("created_at, role, from_owner")
        .gte("created_at", startOfDay(tz, ACTIVITY_DAYS - 1).toISOString())
        .limit(20000),
    ]);
  const activeCount = bots?.filter((b) => b.active).length ?? 0;
  const pending = pendingCount ?? 0;
  const disconnected = accounts?.filter((a) => a.needs_reconnect) ?? [];
  const demo = isDemoUser(user);
  // A trial has no password or Instagram of its own to set up; the bot it makes is only tried in the panel.
  const needsPassword = !demo && user.app_metadata?.has_password !== true;
  const needsSetup = !demo && activeCount === 0;
  const needsFirstBot = demo && !bots?.length;
  const activity = buildActivity(messageRows ?? [], tz);
  const total = totalCount ?? 0;
  const botRows = (bots ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    value: (b.conversations as unknown as { count: number }[])[0]?.count ?? 0,
    href: `/dashboard/conversaciones?bot=${b.id}`,
  }));

  // The one finding of the screen, stated first.
  const finding = demo
    ? "Estás en modo prueba: explora el panel y prueba tus bots en el celular de prueba."
    : activeCount === 0
      ? "Tu bot todavía no está activo, así que nadie responde los DMs."
      : pending > 0
        ? `${pending} ${pending === 1 ? "conversación espera" : "conversaciones esperan"} tu respuesta.`
        : "Todo al día: el bot está atendiendo y no hay nada pendiente.";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="text-muted">{finding}</p>
        </div>
        <Link
          href={pending > 0 ? "/dashboard/conversaciones?estado=pendiente" : "/dashboard/conversaciones"}
          className={btnPrimary}
        >
          <NavPending to={pending > 0 ? "/dashboard/conversaciones?estado=pendiente" : "/dashboard/conversaciones"} />
          {pending > 0 ? "Responder pendientes" : "Abrir conversaciones"}
        </Link>
      </header>

      {(needsSetup || needsFirstBot || disconnected.length > 0 || needsPassword) && (
        <div className="flex flex-col gap-2">
          {needsFirstBot && (
            <Notice href="/dashboard/bot/nuevo" action="Crear bot" tone="accent" icon="spark">
              <strong className="font-medium text-white">Crea tu primer bot de prueba.</strong> Cuéntale de un negocio y
              chatea con él en el celular de prueba.
            </Notice>
          )}
          {needsSetup && (
            <Notice href="/dashboard/empezar" action={accounts?.length ? "Continuar" : "Empezar"} tone="accent" icon="spark">
              <strong className="font-medium text-white">
                {accounts?.length ? "Termina de configurar tu bot." : "Configura tu bot en 4 pasos."}
              </strong>{" "}
              Conecta Instagram, cuéntale de tu negocio, pruébalo y actívalo. Toma unos 5 minutos.
            </Notice>
          )}
          {disconnected.length > 0 && (
            <Notice href="/api/instagram/connect" action="Reconectar" tone="danger" icon="alert" external>
              Instagram desconectó {disconnected.map((a) => `@${a.username}`).join(", ")}. Tu bot no puede responder
              hasta que la vuelvas a conectar.
            </Notice>
          )}
          {needsPassword && (
            <Notice href="/dashboard/cuenta" action="Crear contraseña" icon="user">
              Crea una contraseña para entrar la próxima vez sin esperar un correo.
            </Notice>
          )}
        </div>
      )}

      {/* The day at a glance: four counts, each with a line of context, and the share of chats answered. */}
      <section aria-label="Resumen" className="grid grid-cols-2 gap-2 rounded-2xl bg-panel p-3 lg:grid-cols-5">
        <div className="contents">
          <Figure
            label="Sin responder"
            value={pending}
            hint={pending > 0 ? "esperan tu respuesta" : "todo al día"}
            href="/dashboard/conversaciones?estado=pendiente"
            accent={pending > 0}
          />
          <Figure
            label="Chats de hoy"
            value={todayCount ?? 0}
            hint="con mensajes hoy"
            href="/dashboard/conversaciones?t=hoy"
          />
          <Figure
            label="En pausa"
            value={pausedCount ?? 0}
            hint={pausedCount ? "los atiendes tú" : "el bot atiende todo"}
            href="/dashboard/conversaciones?estado=pausada"
          />
          <Figure
            label="Bots activos"
            value={activeCount}
            hint={`de ${bots?.length ?? 0} ${bots?.length === 1 ? "bot" : "bots"}`}
            href="/dashboard/bots"
          />
        </div>
        <Figure
          label="Atendidas"
          value={total > 0 ? Math.round(((total - pending) / total) * 100) : 0}
          unit="%"
          hint={total > 0 ? `de ${total.toLocaleString("es")} ${total === 1 ? "chat" : "chats"}` : "aún sin chats"}
          href="/dashboard/conversaciones"
          span
        />
      </section>

      {messageRows?.length ? (
        <>
          <TrendCard labels={activity.labels} received={activity.received} sent={activity.sent} />

          <div className="grid gap-5 md:grid-cols-2">
            <RhythmCard byHour={activity.byHour} byWeekday={activity.byWeekday} />
            <SplitCard bot={activity.bot} owner={activity.owner} />
          </div>

          {botRows.length > 0 && <BotBars rows={botRows} />}
        </>
      ) : (
        <section className="flex flex-col items-center gap-5 rounded-2xl bg-panel px-6 py-14 text-center">
          <ChartsIllustration />
          <div className="flex max-w-md flex-col gap-1">
            <h2 className="text-lg font-semibold">Aún no hay datos para las gráficas</h2>
            <p className="text-sm text-muted">
              {demo
                ? "Se llenan con los mensajes reales de Instagram, y en modo prueba tu bot solo se prueba en el panel. Con tu cuenta definitiva verás aquí la actividad, los horarios y quién responde."
                : "Cuando tus clientes te escriban por Instagram, aquí verás la actividad, los horarios con más mensajes y quién responde."}
            </p>
          </div>
        </section>
      )}
    </main>
  );
}

// Every cell has the same three rows (label, figure, hint), each on one line, so figures sit at the same height.
function Figure({
  label,
  value,
  unit,
  hint,
  href,
  accent,
  span,
}: {
  label: string;
  value: number;
  unit?: string;
  hint: string;
  href: string;
  accent?: boolean;
  /** Take the full width on a phone, where the strip is two columns. */
  span?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex min-w-0 flex-col justify-between gap-2 rounded-xl p-3 transition hover:bg-raised ${
        span ? "col-span-2 lg:col-span-1" : ""
      }`}
    >
      <span className="flex items-center gap-2 truncate whitespace-nowrap text-sm text-muted transition group-hover:text-white">
        {label}
        <NavPending to={href} />
      </span>
      <span className="flex h-12 items-center">
        <span className={`font-display text-5xl font-semibold leading-none tabular-nums ${accent ? "text-limetext" : ""}`}>
          {value.toLocaleString("es")}
          {unit && <span className="ml-0.5 text-3xl">{unit}</span>}
        </span>
      </span>
      <span className="truncate whitespace-nowrap text-xs text-muted">{hint}</span>
    </Link>
  );
}

function Notice({
  href,
  action,
  tone,
  icon,
  external,
  children,
}: {
  href: string;
  action: string;
  tone?: "accent" | "danger";
  icon: IconName;
  external?: boolean;
  children: React.ReactNode;
}) {
  const tint = tone === "danger" ? "text-red-400" : tone === "accent" ? "text-limetext" : "text-muted";
  const body = (
    <>
      <Icon name={icon} className={`mt-0.5 size-[18px] ${tint}`} />
      <span className="min-w-0 flex-1 text-sm text-zinc-300">{children}</span>
      <span className={`shrink-0 text-sm font-medium ${tone === "danger" ? "text-red-300" : "text-white"}`}>
        {action} <Icon name="arrowRight" className="inline size-3.5 align-[-2px]" />
      </span>
    </>
  );
  const cls = "flex items-start gap-3 rounded-lg bg-panel px-4 py-3 transition hover:bg-raised";
  return external ? (
    <a href={href} className={cls}>
      {body}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {body}
    </Link>
  );
}
