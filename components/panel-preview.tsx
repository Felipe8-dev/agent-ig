import { BotBars, RhythmCard, SplitCard, TrendCard } from "./charts";
import { Icon, type IconName } from "./icons";
import { Logo } from "./ui";

// The real dashboard on the landing page: the same charts and the same markup as app/dashboard, fed with sample data.
// The menu is drawn, not linked, since a visitor has no panel to go to yet.

const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2026, 7, 28);
const dayLabel = new Intl.DateTimeFormat("es", { timeZone: "UTC", day: "numeric", month: "short" });

// 60 days of a small shop slowly getting busier, slower on Sundays, with some unevenness so it reads like real traffic.
const WOBBLE = [3, -2, 5, 1, -4, 6, -1, 2, -3, 4];
const LABELS = Array.from({ length: 60 }, (_, i) => dayLabel.format(FIRST_DAY + i * DAY_MS).replace(".", ""));
const RECEIVED = LABELS.map((_, i) => Math.round((16 + i * 0.42 + WOBBLE[i % 10]) * (i % 7 === 3 ? 0.55 : 1)));
const SENT = RECEIVED.map((n, i) => Math.max(0, n - (i % 6 === 0 ? 2 : 1)));
const BY_HOUR = [6, 3, 1, 1, 0, 1, 3, 9, 21, 34, 42, 48, 57, 49, 38, 41, 52, 66, 78, 92, 104, 96, 71, 28];
const BY_WEEKDAY = [118, 126, 134, 149, 187, 212, 93];
const BOTS = [
  { id: "1", name: "Dulce Hogar", value: 412, href: "/prueba" },
  { id: "2", name: "Pedidos", value: 186, href: "/prueba" },
  { id: "3", name: "Atención", value: 74, href: "/prueba" },
];

const NAV: { title: string; items: { label: string; icon: IconName; active?: boolean; pending?: number }[] }[] = [
  {
    title: "General",
    items: [
      { label: "Dashboard", icon: "home", active: true },
      { label: "Conversaciones", icon: "chat", pending: 3 },
      { label: "Contactos", icon: "users" },
      { label: "Mis bots", icon: "bot" },
    ],
  },
  { title: "Organización", items: [{ label: "Etiquetas", icon: "tag" }] },
  { title: "Cuenta", items: [{ label: "Configuración", icon: "settings" }] },
];

const FIGURES = [
  { label: "Sin responder", value: "3", hint: "por contestar", accent: true },
  { label: "Chats de hoy", value: "38", hint: "con mensajes hoy" },
  { label: "En pausa", value: "2", hint: "los atiendes tú" },
  { label: "Bots activos", value: "3", hint: "de 3 bots" },
  { label: "Atendidas", value: "99", unit: "%", hint: "de 672 chats", span: true },
];

function Sidebar() {
  return (
    <div className="hidden w-64 shrink-0 flex-col gap-6 bg-panel p-4 lg:flex">
      <div className="px-2 pt-1">
        <Logo />
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-raised p-3.5">
        <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-panel">
          <Icon name="bot" className="size-5 text-limetext" />
          <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-lime ring-2 ring-raised" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">3 bots activos</span>
          <span className="truncate text-xs text-muted">Respondiendo tus DMs</span>
        </span>
      </div>
      <div className="flex flex-col gap-5">
        {NAV.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted">{group.title}</p>
            {group.items.map((item) => (
              <span
                key={item.label}
                className={`flex items-center gap-3 rounded-2xl p-1.5 pr-3 text-sm ${item.active ? "bg-raised font-medium text-white" : "text-muted"}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${item.active ? "bg-lime text-onlime shadow-sm" : "text-muted"}`}>
                  <Icon name={item.icon} className="size-[18px]" />
                </span>
                {item.label}
                {item.pending && (
                  <span className="ml-auto min-w-5 rounded-full bg-lime px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none text-onlime">
                    {item.pending}
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-3 rounded-2xl bg-raised p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-panel font-display text-lg font-semibold text-limetext ring-1 ring-line">D</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">dulcehogar</span>
          <span className="truncate text-xs text-muted">hola@dulcehogar.co</span>
        </span>
      </div>
    </div>
  );
}

export function PanelPreview() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-20 lg:pb-28">
      <div className="flex max-w-3xl flex-col gap-4">
        <h2 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">Todo lo que pasa en tus DMs, en un solo panel.</h2>
        <p className="text-lg leading-relaxed text-muted">
          Mira cuántos te escriben, a qué hora y quién les responde. Pasa el mouse por las gráficas: son las mismas de tu panel.
        </p>
      </div>
      <figure className="flex flex-col gap-3">
        <div className="relative overflow-hidden rounded-3xl bg-lime p-2 sm:p-5 lg:p-8">
          <div className="dots-bg [--dot:rgb(10_10_10/0.14)]" />
          <div role="group" aria-label="Vista del panel con datos de ejemplo" className="relative overflow-hidden rounded-2xl bg-ink text-white shadow-2xl shadow-black/40">
            <div aria-hidden className="flex items-center gap-2 border-b border-line bg-panel px-4 py-3">
              <span className="size-3 rounded-full bg-[#ff5f57]" />
              <span className="size-3 rounded-full bg-[#febc2e]" />
              <span className="size-3 rounded-full bg-[#28c840]" />
              <span className="ml-3 min-w-0 flex-1 truncate rounded-lg bg-raised px-3 py-1 text-xs text-muted sm:max-w-sm">agentig · Dashboard</span>
            </div>
            <div className="flex">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col gap-8 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col gap-1.5">
                  <p className="font-display text-3xl font-semibold">Dashboard</p>
                  <p className="text-muted">3 conversaciones esperan tu respuesta.</p>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-panel p-3 xl:grid-cols-5">
                  {FIGURES.map((f) => (
                    <div key={f.label} className={`flex min-w-0 flex-col justify-between gap-2 rounded-xl p-3 ${f.span ? "col-span-2 xl:col-span-1" : ""}`}>
                      <span className="truncate text-sm text-muted">{f.label}</span>
                      <span className="flex h-12 items-center">
                        <span className={`font-display text-5xl font-semibold leading-none tabular-nums ${f.accent ? "text-limetext" : ""}`}>
                          {f.value}
                          {f.unit && <span className="ml-0.5 text-3xl">{f.unit}</span>}
                        </span>
                      </span>
                      <span className="truncate text-xs text-muted">{f.hint}</span>
                    </div>
                  ))}
                </div>

                <TrendCard labels={LABELS} received={RECEIVED} sent={SENT} />
                <div className="grid gap-5 md:grid-cols-2">
                  <RhythmCard byHour={BY_HOUR} byWeekday={BY_WEEKDAY} />
                  <SplitCard bot={1284} owner={97} />
                </div>
                <BotBars rows={BOTS} />
              </div>
            </div>
          </div>
        </div>
        <figcaption className="text-xs text-muted">Así se ve tu panel. Los datos de esta vista son de ejemplo.</figcaption>
      </figure>
    </section>
  );
}
