"use client";

import { useId, useState } from "react";
import { Icon } from "./icons";

// Charts for Inicio, drawn in plain SVG/HTML from the panel's own numbers. Their shapes come from the Chubai
// panels (area trend with a period switch, donut with the rate in the middle, labelled bars, bars with the name
// inside, progress ring), recoloured with this panel's tokens: lime for what matters, neutral for the rest.
// Each has a hover layer and a table or label for screen readers.

const fmt = (n: number) => n.toLocaleString("es");
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

// A round ceiling that divides evenly into four grid steps, so every tick is a whole number.
function niceMax(max: number) {
  const m = Math.max(4, max);
  const step = Math.pow(10, Math.floor(Math.log10(m / 4)));
  const unit = [1, 2, 2.5, 5, 10].map((f) => f * step).find((s) => s * 4 >= m) ?? step * 10;
  return Math.ceil(unit * 4);
}

// ---------------------------------------------------------------------------------------------------------------
// The card every chart sits in: title and description, a control on the right, the chart, a line with the key datum.

export function ChartPanel({
  title,
  description,
  action,
  footer,
  children,
  className = "",
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col rounded-2xl bg-panel ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="flex flex-1 flex-col justify-center px-5 py-4">{children}</div>
      {footer && <div className="px-5 pb-5 text-sm text-muted">{footer}</div>}
    </section>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 gap-0.5 rounded-xl bg-raised p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            o.value === value ? "bg-panel text-white shadow-sm" : "text-muted hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Trend: area chart of messages per day, with a period switch, a reference line at the average and a comparison
// with the stretch just before.

const W = 640;

export function TrendCard({ labels, received, sent }: { labels: string[]; received: number[]; sent: number[] }) {
  const [days, setDays] = useState<"7" | "14" | "30">("14");
  const [metric, setMetric] = useState<"received" | "sent">("received");
  const [hover, setHover] = useState<number | null>(null);
  const gradient = useId();

  const span = Number(days);
  const n = labels.length;
  const series = metric === "received" ? received : sent;
  const current = series.slice(n - span);
  const before = series.slice(n - 2 * span, n - span);
  const shownLabels = labels.slice(n - span);
  const total = sum(current);
  const previous = sum(before);
  const change = previous > 0 ? ((total - previous) / previous) * 100 : null;
  const average = total / span;
  const name = metric === "received" ? "Mensajes de clientes" : "Respuestas";

  const H = 240;
  const L = 36;
  const R = 12;
  const T = 14;
  const B = 28;
  const max = niceMax(Math.max(...current, average));
  const x = (i: number) => L + (i / (span - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = current.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(span - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const every = span > 10 ? Math.ceil(span / 6) : 1;

  function move(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(Math.min(span - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * (span - 1)))));
  }

  return (
    <ChartPanel
      title="Actividad"
      description={`${name} por día`}
      action={
        <div className="flex flex-wrap gap-2">
          <Segmented
            label="Qué mostrar"
            value={metric}
            onChange={setMetric}
            options={[
              { value: "received", label: "Clientes" },
              { value: "sent", label: "Respuestas" },
            ]}
          />
          <Segmented
            label="Periodo"
            value={days}
            onChange={(v) => {
              setDays(v);
              setHover(null);
            }}
            options={[
              { value: "7", label: "7 días" },
              { value: "14", label: "14 días" },
              { value: "30", label: "30 días" },
            ]}
          />
        </div>
      }
      footer={
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Icon name="spark" className="size-4 text-limetext" />
          <span className="text-white">
            {change === null
              ? `${fmt(total)} en los últimos ${span} días.`
              : `${change >= 0 ? "Subió" : "Bajó"} ${Math.abs(change).toFixed(1).replace(".", ",")} % frente a los ${span} días anteriores.`}
          </span>
          <span>
            {fmt(total)} en total · {average.toFixed(1).replace(".", ",")} por día
          </span>
        </p>
      }
    >
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y text-limetext"
          role="img"
          aria-label={`${name} por día en los últimos ${span} días: ${fmt(total)} en total.`}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="currentColor" stopOpacity={0.28} />
              <stop offset="95%" stopColor="currentColor" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((t) => {
            const v = (max / 4) * t;
            return (
              <g key={t}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth={1} strokeOpacity={0.8} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {shownLabels.map((l, i) =>
            i === span - 1 || (i % every === 0 && span - 1 - i >= 2) ? (
              <text
                key={l + i}
                x={x(i)}
                y={H - 8}
                textAnchor={i === 0 ? "start" : i === span - 1 ? "end" : "middle"}
                className="fill-muted text-[11px]"
              >
                {l}
              </text>
            ) : null,
          )}

          <g className="text-limetext">
            <path d={area} fill={`url(#${gradient})`} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          </g>

          {total > 0 && (
            <g>
              <line x1={L} x2={W - R} y1={y(average)} y2={y(average)} className="stroke-zinc-500" strokeWidth={1} strokeDasharray="4 4" />
              <text x={W - R} y={y(average) - 5} textAnchor="end" className="fill-muted text-[10px]">
                Promedio {average.toFixed(1).replace(".", ",")}
              </text>
            </g>
          )}

          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="stroke-zinc-500" strokeWidth={1} />
              <circle cx={x(hover)} cy={y(current[hover])} r={4.5} className="fill-limetext stroke-panel" strokeWidth={2} />
            </g>
          )}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-32 rounded-lg border border-line bg-ink px-3 py-2 text-xs shadow-xl shadow-black/30"
            style={{
              left: `${(x(hover) / W) * 100}%`,
              transform: `translateX(${hover > span / 2 ? "calc(-100% - 12px)" : "12px"})`,
            }}
          >
            <p className="font-medium text-white">{shownLabels[hover]}</p>
            <p className="flex items-center justify-between gap-4">
              <span className="text-muted">{metric === "received" ? "Clientes" : "Respuestas"}</span>
              <span className="tabular-nums text-white">{fmt(current[hover])}</span>
            </p>
          </div>
        )}

        {total === 0 && (
          <p className="pointer-events-none absolute inset-x-0 top-[40%] text-center text-sm text-muted">
            Todavía no hay mensajes en estos días.
          </p>
        )}
      </div>

      <table className="sr-only">
        <caption>{name} por día</caption>
        <thead>
          <tr>
            <th>Día</th>
            <th>Mensajes</th>
          </tr>
        </thead>
        <tbody>
          {shownLabels.map((l, i) => (
            <tr key={l + i}>
              <td>{l}</td>
              <td>{current[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartPanel>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Rhythm: when customers write, by hour of the day or by weekday. Bars with their value on top; the peak in lime.

export function RhythmCard({ byHour, byWeekday }: { byHour: number[]; byWeekday: number[] }) {
  const [view, setView] = useState<"hour" | "weekday">("hour");
  const [hover, setHover] = useState<number | null>(null);
  const values = view === "hour" ? byHour : byWeekday;
  const labels = view === "hour" ? byHour.map((_, i) => `${i}h`) : ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const long =
    view === "hour"
      ? byHour.map((_, i) => `${String(i).padStart(2, "0")}:00 – ${String((i + 1) % 24).padStart(2, "0")}:00`)
      : ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  const max = Math.max(...values);
  const peak = max > 0 ? values.indexOf(max) : -1;
  const count = values.length;

  const W = 380;
  const H = 220;
  const L = 8;
  const R = 8;
  const T = 24;
  const B = 24;
  const slot = (W - L - R) / count;
  const barW = Math.min(view === "hour" ? slot - 6 : 56, slot - 6);
  const cx = (i: number) => L + slot * i + slot / 2;
  const h = (v: number) => (max === 0 ? 0 : (v / max) * (H - T - B));
  const labelEvery = view === "hour" ? 3 : 1;

  return (
    <ChartPanel
      title="¿Cuándo te escriben?"
      description="Mensajes de clientes en los últimos 30 días"
      action={
        <Segmented
          label="Ver por"
          value={view}
          onChange={(v) => {
            setView(v);
            setHover(null);
          }}
          options={[
            { value: "hour", label: "Hora" },
            { value: "weekday", label: "Día" },
          ]}
        />
      }
      footer={
        peak >= 0 ? (
          <p className="flex items-center gap-2">
            <Icon name="clock" className="size-4 text-limetext" />
            <span className="text-white">
              {view === "hour" ? `Más mensajes entre ${long[peak]}.` : `El ${long[peak].toLowerCase()} es el día más movido.`}
            </span>
          </p>
        ) : (
          <p>Cuando lleguen mensajes verás aquí cuándo escriben.</p>
        )
      }
    >
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label={
            peak >= 0
              ? `Mensajes de clientes por ${view === "hour" ? "hora" : "día de la semana"}. El pico es ${long[peak]}, con ${fmt(max)}.`
              : "Todavía no hay mensajes de clientes."
          }
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - box.left) / box.width) * W;
            setHover(Math.min(count - 1, Math.max(0, Math.floor((px - L) / slot))));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="stroke-line" strokeWidth={1} />
          {values.map((v, i) => {
            const top = H - B - h(v);
            const on = i === peak || i === hover;
            const r = Math.min(8, barW / 2);
            return (
              <g key={i}>
                {v > 0 ? (
                  <path
                    d={`M${cx(i) - barW / 2} ${H - B} V${top + r} Q${cx(i) - barW / 2} ${top} ${cx(i) - barW / 2 + r} ${top} H${cx(i) + barW / 2 - r} Q${cx(i) + barW / 2} ${top} ${cx(i) + barW / 2} ${top + r} V${H - B} Z`}
                    className={on ? "fill-limetext" : "fill-zinc-700"}
                  />
                ) : (
                  <rect x={cx(i) - barW / 2} y={H - B - 2} width={barW} height={2} rx={1} className="fill-zinc-700" />
                )}
                {(view === "weekday" || on) && v > 0 && (
                  <text x={cx(i)} y={top - 7} textAnchor="middle" className="fill-white text-[11px] font-medium tabular-nums">
                    {fmt(v)}
                  </text>
                )}
                {i % labelEvery === 0 && (
                  <text x={cx(i)} y={H - 6} textAnchor="middle" className="fill-muted text-[11px] tabular-nums">
                    {labels[i]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-ink px-3 py-2 text-xs shadow-xl shadow-black/30"
            style={{
              left: `${(cx(hover) / W) * 100}%`,
              transform: `translateX(${hover > count / 2 ? "calc(-100% - 8px)" : "8px"})`,
            }}
          >
            <p className="font-medium text-white">{long[hover]}</p>
            <p className="tabular-nums text-muted">
              {fmt(values[hover])} {values[hover] === 1 ? "mensaje" : "mensajes"}
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Mensajes de clientes por {view === "hour" ? "hora" : "día"}</caption>
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <th>{long[i]}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartPanel>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Split: a donut with the bot's share in the middle and the legend with exact figures beside it.

export function SplitCard({ bot, owner }: { bot: number; owner: number }) {
  const total = bot + owner;
  const parts = [
    { label: "Bot", value: bot, tone: "text-limetext", dot: "bg-lime" },
    { label: "Tú (a mano)", value: owner, tone: "text-zinc-400", dot: "bg-zinc-400" },
  ].sort((a, b) => b.value - a.value);

  const size = 156;
  const stroke = 22;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const gap = total > 0 && parts.filter((p) => p.value > 0).length > 1 ? 6 : 0;
  let offset = 0;

  return (
    <ChartPanel
      title="Quién responde"
      description="Respuestas de los últimos 30 días"
      footer={
        total > 0 ? (
          <p className="flex items-center gap-2">
            <Icon name="bot" className="size-4 text-limetext" />
            <span className="text-white">
              {fmt(total)} {total === 1 ? "respuesta" : "respuestas"} en total.
            </span>
          </p>
        ) : (
          <p>Todavía no hay respuestas en este periodo.</p>
        )
      }
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label={parts.map((p) => `${p.label}: ${fmt(p.value)}`).join(", ")}
          >
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-raised" />
            {total > 0 &&
              parts
                .filter((p) => p.value > 0)
                .map((p) => {
                  const len = (p.value / total) * circ;
                  const dash = Math.max(0, len - gap);
                  const el = (
                    <circle
                      key={p.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={r}
                      fill="none"
                      strokeWidth={stroke}
                      strokeDasharray={`${dash} ${circ - dash}`}
                      strokeDashoffset={-offset}
                      className={p.tone === "text-limetext" ? "stroke-limetext" : "stroke-zinc-400"}
                    >
                      <title>{`${p.label}: ${fmt(p.value)}`}</title>
                    </circle>
                  );
                  offset += len;
                  return el;
                })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-semibold tabular-nums">
              {total > 0 ? `${Math.round((bot / total) * 100)} %` : "—"}
            </span>
            <span className="text-xs text-muted">del bot</span>
          </div>
        </div>

        <ul className="flex w-full flex-col gap-3">
          {parts.map((p) => (
            <li key={p.label} className="flex items-center gap-2.5 text-sm">
              <span className={`size-3 shrink-0 rounded ${p.dot}`} aria-hidden />
              <span className="flex-1 text-zinc-300">{p.label}</span>
              <span className="font-semibold tabular-nums">{fmt(p.value)}</span>
              <span className="w-14 text-right text-xs tabular-nums text-muted">
                {total > 0 ? `${((p.value / total) * 100).toFixed(1).replace(".", ",")} %` : "—"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartPanel>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Ranking: horizontal bars with the name inside and the figure on the right; only the first is in lime.

export function BotBars({ rows }: { rows: { id: string; name: string; value: number; href: string }[] }) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...sorted.map((r) => r.value));
  return (
    <ChartPanel
      title="Conversaciones por bot"
      description="Cuántos clientes ha atendido cada bot"
      footer={
        sorted[0]?.value > 0 ? (
          <p className="flex items-center gap-2">
            <Icon name="bot" className="size-4 text-limetext" />
            <span className="text-white">{sorted[0].name} es el que más conversa.</span>
          </p>
        ) : (
          <p>Cuando tus bots reciban mensajes, verás aquí cuál conversa más.</p>
        )
      }
    >
      <ul className="flex flex-col gap-2.5">
        {sorted.map((r, i) => (
          <li key={r.id} className="flex items-center gap-3">
            <a
              href={r.href}
              title={`${r.name}: ${fmt(r.value)} conversaciones`}
              className={`flex h-10 min-w-24 items-center rounded-xl px-3 text-sm font-medium transition hover:brightness-110 ${
                i === 0 && r.value > 0 ? "bg-lime text-onlime" : "bg-zinc-700 text-white"
              }`}
              style={{ width: `${Math.max(14, (r.value / max) * 100)}%` }}
            >
              <span className="truncate">{r.name}</span>
            </a>
            <span className="shrink-0 text-sm font-semibold tabular-nums">{fmt(r.value)}</span>
          </li>
        ))}
      </ul>
    </ChartPanel>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Ring: a rate as a progress ring, with the figure in the middle.

export function RateRing({
  rate,
  hasData,
  label,
  size = 76,
  bare = false,
}: {
  rate: number;
  hasData: boolean;
  label: string;
  size?: number;
  /** Only the ring, without the figure inside or the label beside it. */
  bare?: boolean;
}) {
  const stroke = bare ? 6 : 8;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const progress = hasData ? Math.min(Math.max(rate, 0), 100) / 100 : 0;
  const ring = (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={hasData ? `${label}: ${Math.round(rate)} %` : label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-raised" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - progress)}
          className="stroke-limetext"
          style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      {!bare && (
        <span className="absolute inset-0 grid place-items-center font-display text-lg font-semibold tabular-nums">
          {hasData ? `${Math.round(rate)}%` : "—"}
        </span>
      )}
    </div>
  );
  if (bare) return ring;
  return (
    <div className="flex items-center gap-3.5">
      {ring}
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}
