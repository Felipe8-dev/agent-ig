import Link from "next/link";
import { ActivityChart, HourChart, SplitBar } from "@/components/charts";
import { Icon, type IconName } from "@/components/icons";
import { NavPending } from "@/components/nav-pending";
import { Avatar, btnPrimary } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { ACTIVITY_DAYS, buildActivity } from "@/lib/activity";
import { customerName } from "@/lib/conversations";
import { getTimeZone, formatRelative, startOfDay } from "@/lib/time";

export default async function Dashboard() {
  const { supabase, user } = await requireUser();

  const tz = await getTimeZone();
  const [
    { data: accounts },
    { data: bots },
    { count: todayCount },
    { count: pendingCount },
    { count: pausedCount },
    { data: recent },
    { data: messageRows },
  ] =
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
        .limit(8),
      // Two weeks of messages, only the columns the charts need.
      supabase
        .from("messages")
        .select("created_at, role, from_owner")
        .gte("created_at", startOfDay(tz, ACTIVITY_DAYS - 1).toISOString())
        .limit(10000),
    ]);
  const activeCount = bots?.filter((b) => b.active).length ?? 0;
  const pending = pendingCount ?? 0;
  const disconnected = accounts?.filter((a) => a.needs_reconnect) ?? [];
  const needsPassword = user.app_metadata?.has_password !== true;
  const activity = buildActivity(messageRows ?? [], tz);
  const peakHour = activity.byHour.some((v) => v > 0) ? activity.byHour.indexOf(Math.max(...activity.byHour)) : -1;
  const hh = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;

  // The one finding of the screen, stated first.
  const finding =
    activeCount === 0
      ? "Tu bot todavía no está activo, así que nadie responde los DMs."
      : pending > 0
        ? `${pending} ${pending === 1 ? "conversación espera" : "conversaciones esperan"} tu respuesta.`
        : "Todo al día: el bot está atendiendo y no hay nada pendiente.";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-semibold">Inicio</h1>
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

      {(activeCount === 0 || disconnected.length > 0 || needsPassword) && (
        <div className="flex flex-col gap-2">
          {activeCount === 0 && (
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

      <dl className="flex flex-wrap gap-x-14 gap-y-6">
        <Figure label="Sin responder" value={pending} href="/dashboard/conversaciones?estado=pendiente" accent={pending > 0} />
        <Figure label="Conversaciones hoy" value={todayCount ?? 0} href="/dashboard/conversaciones?t=hoy" />
        <Figure label="En pausa" value={pausedCount ?? 0} href="/dashboard/conversaciones?estado=pausada" />
        <Figure label="Bots activos" value={activeCount} suffix={`de ${bots?.length ?? 0}`} href="/dashboard/bots" />
      </dl>

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold">Actividad</h2>
          <p className="text-sm text-muted">
            {activity.totalReceived > 0 || activity.totalSent > 0
              ? `${activity.totalReceived.toLocaleString("es")} mensajes de clientes y ${activity.totalSent.toLocaleString("es")} respuestas en los últimos ${ACTIVITY_DAYS} días.`
              : `Sin mensajes en los últimos ${ACTIVITY_DAYS} días.`}
          </p>
        </div>
        <ActivityChart labels={activity.labels} received={activity.received} sent={activity.sent} />
      </section>

      <div className="grid gap-12 md:grid-cols-2">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold">¿A qué hora te escriben?</h2>
            <p className="text-sm text-muted">
              {peakHour >= 0
                ? `Más mensajes entre las ${hh(peakHour)} y las ${hh(peakHour + 1)}.`
                : "Cuando lleguen mensajes verás aquí sus horas."}
            </p>
          </div>
          <HourChart values={activity.byHour} />
        </section>

        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold">Quién responde</h2>
            <p className="text-sm text-muted">
              {activity.bot + activity.owner > 0
                ? `De ${(activity.bot + activity.owner).toLocaleString("es")} respuestas, el bot envió ${Math.round(
                    (activity.bot / (activity.bot + activity.owner)) * 100,
                  )} %.`
                : "Todavía no hay respuestas en este periodo."}
            </p>
          </div>
          <SplitBar
            parts={[
              { label: "Bot", value: activity.bot, tone: "lime" },
              { label: "Tú, desde Instagram o el panel", value: activity.owner, tone: "neutral" },
            ]}
          />
        </section>
      </div>

      <section className="flex flex-col">
        <div className="flex items-baseline justify-between border-b border-line pb-3">
          <h2 className="font-medium">Últimas conversaciones</h2>
          {recent?.length ? (
            <Link href="/dashboard/conversaciones" className="text-sm text-muted transition hover:text-white">
              Ver todas
            </Link>
          ) : null}
        </div>
        {recent?.length ? (
          <ul className="flex flex-col">
            {recent.map((c) => {
              const name = customerName(c);
              const waiting = c.last_sender === "customer";
              return (
                <li key={c.id} className="border-b border-line/60">
                  <Link
                    href={`/dashboard/conversaciones?c=${c.id}`}
                    className="-mx-3 flex items-center gap-3 rounded-lg px-3 py-3 transition hover:bg-raised/60"
                  >
                    <Avatar src={c.customer_pic} name={name} size="size-9" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`truncate text-sm ${waiting ? "font-semibold" : "font-medium"}`}>{name}</span>
                      <span className="truncate text-sm text-muted">
                        {c.last_sender === "bot" ? "Bot: " : c.last_sender === "owner" ? "Tú: " : ""}
                        {c.last_message_preview}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted">
                      {waiting && <span className="size-2 rounded-full bg-lime" role="img" aria-label="Sin responder" />}
                      <NavPending to="/dashboard/conversaciones" />
                      {formatRelative(c.last_message_at, tz)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-10 text-sm text-muted">
            Aún no hay conversaciones. Aparecerán aquí cuando tus clientes te escriban por Instagram.
          </p>
        )}
      </section>
    </main>
  );
}

function Figure({
  label,
  value,
  suffix,
  href,
  accent,
}: {
  label: string;
  value: number;
  suffix?: string;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link href={href} className="group flex flex-col gap-1">
      <dd className={`font-display text-5xl font-semibold tabular-nums ${accent ? "text-limetext" : ""}`}>
        {value.toLocaleString("es")}
        {suffix && <span className="ml-2 text-base font-normal text-muted">{suffix}</span>}
      </dd>
      <dt className="flex items-center gap-2 text-sm text-muted transition group-hover:text-white">
        {label}
        <NavPending to={href} />
      </dt>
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
      <Icon name={icon} className={`mt-0.5 ${tint}`} />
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
