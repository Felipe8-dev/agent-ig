"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserBar } from "./browser-frame";
import { Icon, type IconName } from "./icons";
import { InstagramIcon, Logo, StatusPill, btnPrimary, btnSecondary, field } from "./ui";

// A guided tour of making a bot, drawn with the panel's own classes: a cursor walks the same screens and presses the
// same buttons as app/dashboard. Each chapter starts from a known state, so any of them can be jumped to.

type Screen = "dashboard" | "cuenta" | "bots" | "form";
type View = {
  screen: Screen;
  connecting: boolean;
  connected: boolean;
  created: boolean;
  formStep: number;
  name: string;
  tone: string;
  context: string;
  rules: string;
  ask: string;
  reply: string;
  thinking: boolean;
  menu: "provider" | "account" | null;
  provider: boolean;
  account: boolean;
  live: boolean;
  saving: boolean;
};

const NAME = "Asistente de Dulce Hogar";
const TONE = "Cercano, tutea y usa pocos emojis";
const CONTEXT = "Pastelería en Medellín. Torta de chocolate: $65.000. Domicilio: $8.000. Abrimos de 9:00 a 19:00.";
const RULES = "Para pedidos, pide fecha, dirección y nombre.";
const ASK = "¿Cuánto cuesta la torta de chocolate?";
const REPLY = "¡Hola! La torta de chocolate cuesta $65.000 😊 ¿Para qué fecha la quieres?";

const BLANK: View = {
  screen: "dashboard",
  connecting: false,
  connected: false,
  created: false,
  formStep: 0,
  name: "",
  tone: "",
  context: "",
  rules: "",
  ask: "",
  reply: "",
  thinking: false,
  menu: null,
  provider: false,
  account: false,
  live: false,
  saving: false,
};
const CONNECTED: View = { ...BLANK, connected: true, screen: "cuenta" };
const ON_FORM: View = { ...CONNECTED, screen: "form" };
const TRAINED: View = { ...ON_FORM, name: NAME, tone: TONE, context: CONTEXT, rules: RULES, ask: ASK, reply: REPLY, formStep: 1 };
const MODELLED: View = { ...TRAINED, provider: true, formStep: 2 };
const DONE: View = { ...MODELLED, account: true, live: true, created: true, screen: "bots" };

const CHAPTERS = [
  { title: "Conecta tu Instagram", hint: "En Configuración, con tu cuenta de Empresa.", start: BLANK, end: CONNECTED },
  { title: "Crea tu bot", hint: "En Mis bots, con el botón Crear bot.", start: CONNECTED, end: ON_FORM },
  { title: "Entrénalo y pruébalo", hint: "Cuéntale de tu negocio y chatea con él.", start: ON_FORM, end: TRAINED },
  { title: "Elige el modelo", hint: "Groq es gratis, o usa tu API key.", start: TRAINED, end: MODELLED },
  { title: "Actívalo", hint: "Elige la cuenta y responde tus DMs.", start: MODELLED, end: DONE },
];

const NAV: { title: string; items: { key: Screen | "x"; label: string; icon: IconName; id?: string }[] }[] = [
  {
    title: "General",
    items: [
      { key: "dashboard", label: "Dashboard", icon: "home" },
      { key: "x", label: "Conversaciones", icon: "chat" },
      { key: "x", label: "Contactos", icon: "users" },
      { key: "bots", label: "Mis bots", icon: "bot", id: "nav-bots" },
    ],
  },
  { title: "Organización", items: [{ key: "x", label: "Etiquetas", icon: "tag" }] },
  { title: "Cuenta", items: [{ key: "cuenta", label: "Configuración", icon: "settings", id: "nav-config" }] },
];

const PATHS: Record<Screen, [string, string]> = {
  dashboard: ["Dashboard", "/dashboard"],
  cuenta: ["Configuración", "/dashboard/cuenta"],
  bots: ["Mis bots", "/dashboard/bots"],
  form: ["Crear bot", "/dashboard/bot/nuevo"],
};

const FORM_STEPS = [
  { label: "Entrenamiento", hint: "Qué sabe y cómo habla" },
  { label: "Modelo de IA", hint: "El cerebro del bot" },
  { label: "Instagram", hint: "Dónde responde" },
];

class Cancelled extends Error {}

export function BotWalkthrough() {
  const [chapter, setChapter] = useState(0);
  const [view, setView] = useState<View>(BLANK);
  const [cursor, setCursor] = useState({ x: 640, y: 420, down: false });
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(true);
  const [still, setStill] = useState(false);
  const [box, setBox] = useState({ scale: 1, compact: false });

  const outer = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const halted = useRef(false);
  const run = useRef(0);
  const scaleRef = useRef(1);
  const compactRef = useRef(false);

  useEffect(() => {
    halted.current = paused || offscreen;
  }, [paused, offscreen]);

  const W = box.compact ? 560 : 1180;
  const H = box.compact ? 780 : 760;

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const measure = () => {
      const compact = el.offsetWidth < 640;
      const scale = el.offsetWidth / (compact ? 560 : 1180);
      scaleRef.current = scale;
      compactRef.current = compact;
      setBox({ scale, compact });
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    const seen = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting), { threshold: 0.2 });
    seen.observe(el);
    return () => {
      sizes.disconnect();
      seen.disconnect();
    };
  }, []);

  const play = useCallback(async (from: number) => {
    const token = ++run.current;

    // Time only passes while the tour is on screen and not paused.
    const sleep = async (ms: number) => {
      let left = ms;
      while (left > 0) {
        await new Promise((r) => setTimeout(r, 40));
        if (token !== run.current) throw new Cancelled();
        if (!halted.current) left -= 40;
      }
    };
    const patch = (next: Partial<View>) => setView((v) => ({ ...v, ...next }));
    const move = async (target: string) => {
      const s = stage.current;
      const el = s?.querySelector<HTMLElement>(`[data-walk="${target}"]`);
      if (s && el) {
        const a = s.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        setCursor({
          x: (b.left - a.left + Math.min(b.width / 2, 60)) / scaleRef.current,
          y: (b.top - a.top + b.height / 2) / scaleRef.current,
          down: false,
        });
      }
      await sleep(750);
    };
    const click = async (target: string, then: () => void) => {
      await move(target);
      setCursor((c) => ({ ...c, down: true }));
      await sleep(160);
      setCursor((c) => ({ ...c, down: false }));
      then();
      await sleep(450);
    };
    const type = async (target: string, key: "name" | "tone" | "context" | "rules" | "ask", text: string) => {
      await move(target);
      const step = text.length > 50 ? 2 : 1;
      for (let i = step; i <= text.length + step - 1; i += step) {
        patch({ [key]: text.slice(0, i) });
        await sleep(24);
      }
      await sleep(200);
    };

    const scripts = [
      async () => {
        await sleep(700);
        await click("nav-config", () => patch({ screen: "cuenta" }));
        await sleep(500);
        await click("connect", () => patch({ connecting: true }));
        await sleep(1100);
        patch({ connecting: false, connected: true });
        await sleep(1300);
      },
      async () => {
        await sleep(400);
        await click("nav-bots", () => patch({ screen: "bots" }));
        await sleep(500);
        await click("create", () => patch({ screen: "form" }));
        await sleep(700);
      },
      async () => {
        await type("f-name", "name", NAME);
        await type("f-tone", "tone", TONE);
        await type("f-context", "context", CONTEXT);
        await type("f-rules", "rules", RULES);
        if (!compactRef.current) {
          await type("phone-input", "ask", ASK);
          patch({ thinking: true });
          await sleep(1000);
          patch({ thinking: false, reply: REPLY });
          await sleep(1800);
        } else {
          patch({ ask: ASK, reply: REPLY });
        }
        await click("next", () => patch({ formStep: 1 }));
        await sleep(400);
      },
      async () => {
        await click("f-provider", () => patch({ menu: "provider" }));
        await sleep(500);
        await click("opt-groq", () => patch({ menu: null, provider: true }));
        await sleep(600);
        await click("next", () => patch({ formStep: 2 }));
        await sleep(400);
      },
      async () => {
        await click("f-account", () => patch({ menu: "account" }));
        await sleep(500);
        await click("opt-account", () => patch({ menu: null, account: true }));
        await sleep(400);
        await click("f-live", () => patch({ live: true }));
        await sleep(600);
        await click("submit", () => patch({ saving: true }));
        await sleep(1000);
        patch({ saving: false, created: true, screen: "bots" });
        await sleep(3500);
      },
    ];

    try {
      for (let i = from; ; i = (i + 1) % CHAPTERS.length) {
        setChapter(i);
        setView(CHAPTERS[i].start);
        await scripts[i]();
        setView(CHAPTERS[i].end);
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) throw err;
    }
  }, []);

  useEffect(() => {
    if (still || offscreen || run.current) return;
    play(0);
  }, [still, offscreen, play]);

  useEffect(() => () => void run.current++, []);

  function jump(i: number) {
    if (still) {
      setChapter(i);
      setView(CHAPTERS[i].end);
      return;
    }
    setPaused(false);
    play(i);
  }

  const [title, path] = PATHS[view.screen];

  return (
    <div className="flex flex-col gap-5">
      <ol className="grid grid-cols-5 gap-2">
        {CHAPTERS.map((c, i) => {
          const current = chapter === i;
          return (
            <li key={c.title}>
              <button
                type="button"
                onClick={() => jump(i)}
                aria-current={current ? "step" : undefined}
                aria-label={`Paso ${i + 1}: ${c.title}`}
                className={`flex h-full w-full items-center justify-center gap-3 rounded-2xl p-2 text-left transition lg:justify-start lg:p-3 ${
                  current ? "bg-raised ring-1 ring-limetext/60" : "hover:bg-raised/60"
                }`}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                    i < chapter ? "bg-lime text-onlime" : current ? "bg-raised text-limetext ring-1 ring-limetext" : "bg-raised text-muted"
                  }`}
                >
                  {i < chapter ? <Icon name="check" className="size-4" /> : i + 1}
                </span>
                <span className="hidden min-w-0 flex-col lg:flex">
                  <span className="text-sm font-medium">{c.title}</span>
                  <span className="text-xs text-muted">{c.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="lg:hidden" aria-live="off">
        <span className="font-semibold">{CHAPTERS[chapter].title}.</span>{" "}
        <span className="text-sm text-muted">{CHAPTERS[chapter].hint}</span>
      </p>

      <div className="overflow-hidden rounded-2xl border border-line">
        <BrowserBar title={title} path={path} />
        <div ref={outer} className="relative bg-ink" style={{ height: H * box.scale }}>
          <div
            ref={stage}
            aria-hidden
            inert
            className="absolute left-0 top-0 origin-top-left overflow-hidden text-white"
            style={{ width: W, height: H, transform: `scale(${box.scale})` }}
          >
            <div className="flex h-full">
              {!box.compact && <Sidebar view={view} />}
              <div className="flex min-w-0 flex-1 flex-col">
                {box.compact && <CompactNav view={view} />}
                <div className="min-h-0 flex-1 overflow-hidden">
                  {view.screen === "dashboard" && <DashboardScreen />}
                  {view.screen === "cuenta" && <AccountScreen view={view} />}
                  {view.screen === "bots" && <BotsScreen view={view} />}
                  {view.screen === "form" && <FormScreen view={view} compact={box.compact} />}
                </div>
              </div>
            </div>

            {!still && (
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-0 top-0 z-30 size-7 drop-shadow-lg transition-[transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translate(${cursor.x}px, ${cursor.y}px) scale(${cursor.down ? 0.8 : 1})` }}
              >
                <path d="M5 3l14 8-6 2-3 6Z" fill="#fff" stroke="#0a0a0a" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          {!still && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Reanudar demostración" : "Pausar demostración"}
              className="absolute bottom-3 left-3 z-40 grid size-9 place-items-center rounded-full bg-lime text-ink transition hover:bg-lime-dim"
            >
              <Icon name={paused ? "play" : "pause"} className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Sidebar({ view }: { view: View }) {
  return (
    <div className="flex w-64 shrink-0 flex-col gap-6 bg-panel p-4">
      <div className="px-2 pt-1">
        <Logo />
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-raised p-3.5">
        <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-panel">
          <Icon name="bot" className={`size-5 ${view.created ? "text-limetext" : "text-muted"}`} />
          <span className={`absolute -right-0.5 -top-0.5 size-3 rounded-full ring-2 ring-raised ${view.created ? "bg-lime" : "bg-zinc-600"}`} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{view.created ? NAME : "Sin bot activo"}</span>
          <span className="truncate text-xs text-muted">{view.created ? "Respondiendo tus DMs" : "Actívalo para responder"}</span>
        </span>
      </div>
      <div className="flex flex-col gap-5">
        {NAV.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted">{group.title}</p>
            {group.items.map((item) => {
              const active = item.key === view.screen || (item.key === "bots" && view.screen === "form");
              return (
                <span
                  key={item.label}
                  data-walk={item.id}
                  className={`flex items-center gap-3 rounded-2xl p-1.5 pr-3 text-sm transition ${active ? "bg-raised font-medium text-white" : "text-muted"}`}
                >
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl transition ${active ? "bg-lime text-onlime shadow-sm" : "text-muted"}`}>
                    <Icon name={item.icon} className="size-[18px]" />
                  </span>
                  {item.label}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function CompactNav({ view }: { view: View }) {
  const items = NAV.flatMap((g) => g.items).filter((i) => i.key !== "x");
  return (
    <div className="flex flex-col gap-3 border-b border-line px-4 py-3">
      <Logo />
      <div className="flex gap-1">
        {items.map((item) => {
          const active = item.key === view.screen || (item.key === "bots" && view.screen === "form");
          return (
            <span key={item.label} data-walk={item.id} className={`flex items-center gap-2 rounded-2xl p-1.5 pr-3 text-sm ${active ? "bg-raised font-medium" : "text-muted"}`}>
              <span className={`grid size-8 place-items-center rounded-xl ${active ? "bg-lime text-onlime" : ""}`}>
                <Icon name={item.icon} className="size-4" />
              </span>
              {item.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function DashboardScreen() {
  const figures = [
    ["Sin responder", "0", "todo al día"],
    ["Chats de hoy", "0", "con mensajes hoy"],
    ["En pausa", "0", "el bot atiende todo"],
    ["Bots activos", "0", "de 0 bots"],
  ];
  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-3xl font-semibold">Dashboard</p>
        <p className="text-muted">Tu bot todavía no está activo, así que nadie responde los DMs.</p>
      </div>
      <p className="flex items-start gap-3 rounded-lg bg-panel px-4 py-3 text-sm text-zinc-300">
        <Icon name="spark" className="mt-0.5 size-[18px] text-limetext" />
        <span>
          <strong className="font-medium text-white">Configura tu bot en 4 pasos.</strong> Conecta Instagram, cuéntale de tu negocio, pruébalo y actívalo.
        </span>
      </p>
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-panel p-3 lg:grid-cols-4">
        {figures.map(([label, value, hint]) => (
          <div key={label} className="flex flex-col gap-2 rounded-xl p-3">
            <span className="truncate text-sm text-muted">{label}</span>
            <span className="font-display text-5xl font-semibold leading-none">{value}</span>
            <span className="truncate text-xs text-muted">{hint}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AccountScreen({ view }: { view: View }) {
  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex flex-col gap-0.5">
        <p className="font-display text-3xl font-semibold">Configuración</p>
        <p className="text-sm text-muted">hola@dulcehogar.co</p>
      </div>
      <section className="flex flex-col gap-5 rounded-2xl bg-panel p-5">
        <div className="flex items-center gap-4">
          <span className="ig-bg grid size-12 shrink-0 place-items-center rounded-2xl text-[#fff]">
            <InstagramIcon className="size-6" />
          </span>
          <span className="flex flex-col">
            <span className="font-semibold">Instagram</span>
            <span className="text-sm text-muted">{view.connected ? "1 cuenta conectada · @dulcehogar" : "Sin cuentas conectadas"}</span>
          </span>
        </div>
        {view.connected ? (
          <div className="flex items-center gap-3.5 rounded-2xl bg-raised p-3.5">
            <span className="ig-bg grid size-12 shrink-0 place-items-center rounded-full font-semibold text-[#fff]">D</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">@dulcehogar</span>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-lime" /> Conectada
              </span>
            </span>
            <span className="rounded-lg px-2.5 py-1.5 text-xs text-muted">Desconectar</span>
          </div>
        ) : (
          <p className="text-sm text-muted">
            No tienes cuentas conectadas. Necesitas una cuenta de Instagram de tipo <span className="text-white">Empresa</span> para que el bot pueda responder tus DMs.
          </p>
        )}
        <span data-walk="connect" className="ig-bg inline-flex w-fit items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#fff] shadow-lg shadow-black/20">
          <InstagramIcon className="size-4" />
          {view.connecting ? "Conectando con Instagram…" : view.connected ? "Conectar otra cuenta" : "Conectar Instagram"}
        </span>
      </section>
    </div>
  );
}

function BotsScreen({ view }: { view: View }) {
  const rows = view.created
    ? [
        { name: NAME, ig: "@dulcehogar", active: true },
        { name: "Bot de pedidos", ig: "—", active: false },
      ]
    : [{ name: "Bot de pedidos", ig: "—", active: false }];
  return (
    <div className="p-8">
      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4">
          <div className="flex flex-col gap-0.5">
            <p className="font-display text-2xl font-semibold">Mis bots</p>
            <p className="text-sm text-muted">Cada cuenta de Instagram puede tener un bot activo a la vez.</p>
          </div>
          <span data-walk="create" className={btnPrimary}>
            <Icon name="spark" className="size-4" /> Crear bot
          </span>
        </header>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-6 py-3 font-medium">Bot</th>
              <th className="px-6 py-3 font-medium">Instagram</th>
              <th className="px-6 py-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.name}>
                <td className="px-6 py-3.5">
                  <span className="flex items-center gap-3 font-medium">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold text-limetext">{r.name[0]}</span>
                    {r.name}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-muted">{r.ig}</td>
                <td className="px-6 py-3.5">
                  <StatusPill active={r.active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Input({ walk, label, value, placeholder, area }: { walk: string; label: string; value: string; placeholder: string; area?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div data-walk={walk} className={`${field} ${area ? "h-20 overflow-hidden" : "truncate"} ${value ? "" : "text-zinc-600"}`}>
        {value || placeholder}
      </div>
    </div>
  );
}

function Select({ walk, label, value, children, open }: { walk: string; label: string; value: React.ReactNode; children?: React.ReactNode; open: boolean }) {
  return (
    <div className="relative flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div data-walk={walk} className={`${field} flex items-center justify-between gap-2`}>
        <span className="min-w-0 truncate">{value}</span>
        <Icon name="chevron" className="size-4 text-muted" />
      </div>
      {open && <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-line bg-panel p-1 shadow-2xl shadow-black/60">{children}</div>}
    </div>
  );
}

function Option({ walk, label, hint }: { walk?: string; label: string; hint?: string }) {
  return (
    <div data-walk={walk} className="flex flex-col rounded-lg px-3 py-2 text-sm hover:bg-raised">
      <span>{label}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

function FormScreen({ view, compact }: { view: View; compact: boolean }) {
  const reached = view.formStep;
  const missing = [!view.name && "Nombre del bot", !view.tone && "Tono", !view.context && "Sobre tu negocio", !view.rules && "Reglas", !view.account && "Cuenta de Instagram"].filter(Boolean);
  return (
    <div className="flex h-full flex-col gap-4 px-6 py-5">
      <div className="flex flex-col gap-1">
        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
          <Icon name="arrowLeft" className="size-4" /> Mis bots
        </span>
        <p className="font-display text-3xl font-semibold">Crear bot</p>
      </div>
      <div className="flex min-h-0 flex-1 gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <ol className="grid grid-cols-3 gap-2">
            {FORM_STEPS.map((s, i) => {
              const current = reached === i;
              const done = i < reached;
              return (
                <li key={s.label} className={`flex items-center gap-2.5 rounded-2xl p-2.5 ${current ? "bg-raised ring-1 ring-limetext/60" : i > reached ? "opacity-50" : ""}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${done ? "bg-lime text-onlime" : current ? "bg-raised text-limetext ring-1 ring-limetext" : "bg-raised text-muted"}`}>
                    {done ? <Icon name="check" className="size-4" /> : i + 1}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{s.label}</span>
                    <span className="truncate text-xs text-muted">{s.hint}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          {reached === 0 && (
            <div className="flex flex-col gap-3.5">
              <p className="font-display text-lg font-semibold">Identidad y conocimiento</p>
              <Input walk="f-name" label="Nombre del bot" value={view.name} placeholder="Ej: Asistente de Dulce Hogar" />
              <Input walk="f-tone" label="Tono" value={view.tone} placeholder="Cercano, con emojis moderados, tutea al cliente" />
              <Input walk="f-context" label="Sobre tu negocio" value={view.context} placeholder="Somos..., estamos en..., horario..., precios..." area />
              <Input walk="f-rules" label="Reglas" value={view.rules} placeholder="No ofrecer descuentos. Para reservas, enviar al link de la bio." />
            </div>
          )}

          {reached === 1 && (
            <div className="flex flex-col gap-4">
              <div>
                <p className="font-display text-lg font-semibold">Modelo de IA</p>
                <p className="text-sm text-muted">El cerebro del bot. Groq es gratis; los demás usan tu propia API key.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Select walk="f-provider" label="Proveedor" value={view.provider ? "Groq (gratis)" : "Elige un proveedor"} open={view.menu === "provider"}>
                  <Option walk="opt-groq" label="Groq (gratis)" />
                  <Option label="OpenAI" hint="Usa tu propia API key" />
                  <Option label="Anthropic (Claude)" hint="Usa tu propia API key" />
                  <Option label="Google Gemini" hint="Usa tu propia API key" />
                </Select>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Modelo</span>
                  <div className={`${field} truncate font-mono`}>openai/gpt-oss-120b</div>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">API key</span>
                <span className="text-xs text-muted">Opcional: si la dejas vacía usa la gratuita.</span>
                <div className={`${field} text-zinc-600`}>sk-...</div>
              </div>
            </div>
          )}

          {reached === 2 && (
            <div className="flex flex-col gap-4">
              <p className="font-display text-lg font-semibold">Instagram</p>
              <Select walk="f-account" label="Cuenta" value={view.account ? "@dulcehogar" : "Sin cuenta"} open={view.menu === "account"}>
                <Option label="Sin cuenta" hint="El bot no responderá hasta que elijas una" />
                <Option walk="opt-account" label="@dulcehogar" hint="Cuenta de Instagram conectada" />
              </Select>
              <div data-walk="f-live" className="flex items-center justify-between gap-4 rounded-xl bg-panel p-4 ring-1 ring-line">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Responder DMs automáticamente</span>
                  <span className="text-sm text-muted">Apágalo cuando quieras responder tú.</span>
                </span>
                <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${view.live ? "bg-lime" : "bg-zinc-700"}`}>
                  <span className={`absolute top-1 size-5 rounded-full transition-all ${view.live ? "left-6 bg-ink" : "left-1 bg-white"}`} />
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <p className="font-display text-lg font-semibold">Revisión</p>
                {FORM_STEPS.map((s, i) => {
                  const ok = i < 2 || view.account;
                  return (
                    <div key={s.label} className="flex items-center gap-3 rounded-xl bg-panel p-3 text-sm ring-1 ring-line">
                      <span className={`grid size-6 place-items-center rounded-full ${ok ? "bg-lime text-onlime" : "bg-red-950/60 text-red-400"}`}>
                        <Icon name={ok ? "check" : "alert"} className="size-3.5" />
                      </span>
                      {s.label}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-3 pb-1">
            {reached > 0 && (
              <span className={btnSecondary}>
                <Icon name="arrowLeft" className="size-4" /> Atrás
              </span>
            )}
            {reached < 2 ? (
              <span data-walk="next" className={`${btnPrimary} min-w-40`}>
                Siguiente <Icon name="arrowRight" className="size-4" />
              </span>
            ) : (
              <span data-walk="submit" className={`${btnPrimary} min-w-40`}>
                {view.saving ? "Creando…" : "Crear bot"}
              </span>
            )}
            {missing.length > 0 && reached === 0 && <span className="text-xs text-muted">Falta: {missing[0]}</span>}
          </div>
        </div>

        {!compact && <Phone view={view} />}
      </div>
    </div>
  );
}

// The test phone from the bot form, at a size that fits next to the form.
function Phone({ view }: { view: View }) {
  const ready = view.context.length >= 30;
  const shownName = view.name || "Tu bot";
  return (
    <div className="flex w-[280px] shrink-0 flex-col gap-2">
      <p className="text-xs font-semibold">Probar el bot</p>
      <div className="flex-1 rounded-[2.6rem] bg-gradient-to-b from-[#52525b] to-[#3f3f46] p-[3px] shadow-2xl shadow-black/60">
        <div className="h-full rounded-[2.5rem] bg-black p-2">
          <div className="relative flex h-full flex-col overflow-hidden rounded-[2.1rem] bg-ink">
            <span className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
            <div className="flex h-9 shrink-0 items-center px-5 pt-1 text-[11px] font-semibold tabular-nums">9:41</div>
            <div className="flex items-center gap-2 border-b border-line px-3 pb-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime text-sm font-semibold text-onlime">{shownName[0]}</span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[13px] font-semibold">{shownName}</span>
                <span className="text-[11px] text-muted">Bot · vista de prueba</span>
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2 overflow-hidden p-3">
              {!ready ? (
                <div className="m-auto flex flex-col items-center gap-2 px-1 text-center">
                  <span className="grid size-10 place-items-center rounded-2xl bg-raised text-muted">
                    <Icon name="settings" className="size-5" />
                  </span>
                  <p className="text-xs font-medium">Aún no hay nada que probar</p>
                  <p className="text-[11px] leading-relaxed text-muted">El bot responde con lo que configures.</p>
                </div>
              ) : (
                <>
                  {view.reply || view.thinking ? <p className="max-w-[88%] self-end rounded-2xl rounded-br-md bg-raised px-3 py-1.5 text-xs">{ASK}</p> : null}
                  {view.thinking && <p className="self-start text-xs text-muted">Escribiendo…</p>}
                  {view.reply && <p className="max-w-[88%] self-start rounded-2xl rounded-bl-md bg-lime px-3 py-1.5 text-xs text-onlime">{view.reply}</p>}
                </>
              )}
            </div>
            <div className="flex items-center gap-2 border-t border-line p-2.5">
              <span data-walk="phone-input" className={`min-w-0 flex-1 truncate rounded-full bg-raised px-3 py-1.5 text-xs ${view.ask && !view.reply && !view.thinking ? "text-white" : "text-muted"}`}>
                {view.reply || view.thinking ? "Escribe como un cliente" : view.ask || "Escribe como un cliente"}
              </span>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lime text-onlime">
                <Icon name="arrowRight" className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
