"use client";

import { useState } from "react";

// Charts drawn straight to SVG from the panel's own numbers: thin marks, faint grid, one hue for the data that
// matters and a neutral for the rest. Each has a hover layer, a legend where there are two series, and a
// table for screen readers.

const W = 640;
const fmt = (n: number) => n.toLocaleString("es");

// A round ceiling that divides evenly into four grid steps, so every tick is a whole number.
function niceMax(max: number) {
  const m = Math.max(4, max);
  const step = Math.pow(10, Math.floor(Math.log10(m / 4)));
  const unit = [1, 2, 2.5, 5, 10].map((f) => f * step).find((s) => s * 4 >= m) ?? step * 10;
  return Math.ceil(unit * 4);
}

function pointerIndex(e: React.PointerEvent<SVGSVGElement>, count: number, left: number, right: number) {
  const box = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width) * W;
  const t = (x - left) / (W - left - right);
  return Math.min(count - 1, Math.max(0, Math.round(t * (count - 1))));
}

export function ActivityChart({
  labels,
  received,
  sent,
}: {
  labels: string[];
  received: number[];
  sent: number[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 232;
  const L = 34;
  const R = 12;
  const T = 12;
  const B = 28;
  const max = niceMax(Math.max(...received, ...sent));
  const n = labels.length;
  const x = (i: number) => L + (i / (n - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${path(received)} L${x(n - 1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const quiet = received.every((v) => v === 0) && sent.every((v) => v === 0);
  const every = n > 10 ? 3 : 1;

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-4 rounded-full bg-limetext" aria-hidden /> Mensajes de clientes
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-4 rounded-full bg-zinc-400" aria-hidden /> Respuestas (bot y tú)
        </span>
      </figcaption>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label={`Mensajes por día en los últimos ${n} días: ${fmt(received.reduce((a, b) => a + b, 0))} recibidos y ${fmt(sent.reduce((a, b) => a + b, 0))} enviados.`}
          onPointerMove={(e) => setHover(pointerIndex(e, n, L, R))}
          onPointerLeave={() => setHover(null)}
        >
          {[0, 1, 2, 3, 4].map((t) => {
            const v = (max / 4) * t;
            return (
              <g key={t}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className={t === 0 ? "stroke-zinc-600" : "stroke-line"} strokeWidth={1} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {labels.map((l, i) =>
            // the last day is always named; a regular label too close to it would collide
            i === n - 1 || (i % every === 0 && n - 1 - i >= 2) ? (
              <text key={l + i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted text-[11px]">
                {l}
              </text>
            ) : null,
          )}

          <path d={area} className="fill-limetext/10" />
          <path d={path(sent)} fill="none" className="stroke-zinc-400" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <path d={path(received)} fill="none" className="stroke-limetext" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="stroke-zinc-600" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={x(hover)} cy={y(sent[hover])} r={4} className="fill-zinc-400 stroke-ink" strokeWidth={2} />
              <circle cx={x(hover)} cy={y(received[hover])} r={4} className="fill-limetext stroke-ink" strokeWidth={2} />
            </g>
          )}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-xl shadow-black/30"
            style={{
              left: `${(x(hover) / W) * 100}%`,
              transform: `translateX(${hover > n / 2 ? "calc(-100% - 12px)" : "12px"})`,
            }}
          >
            <p className="mb-1 font-medium text-white">{labels[hover]}</p>
            <p className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full bg-limetext" /> Clientes
              </span>
              <span className="tabular-nums text-white">{fmt(received[hover])}</span>
            </p>
            <p className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-full bg-zinc-400" /> Respuestas
              </span>
              <span className="tabular-nums text-white">{fmt(sent[hover])}</span>
            </p>
          </div>
        )}

        {quiet && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-sm text-muted">
            Todavía no hay mensajes en estos días.
          </p>
        )}
      </div>

      <table className="sr-only">
        <caption>Mensajes por día</caption>
        <thead>
          <tr>
            <th>Día</th>
            <th>Clientes</th>
            <th>Respuestas</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((l, i) => (
            <tr key={l + i}>
              <td>{l}</td>
              <td>{received[i]}</td>
              <td>{sent[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function HourChart({ values }: { values: number[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const H = 190;
  const L = 8;
  const R = 8;
  const T = 22;
  const B = 24;
  const max = Math.max(...values);
  const peak = max > 0 ? values.indexOf(max) : -1;
  const slot = (W - L - R) / 24;
  const barW = Math.max(6, slot - 6);
  const h = (v: number) => (max === 0 ? 0 : (v / max) * (H - T - B));
  const cx = (i: number) => L + slot * i + slot / 2;

  return (
    <figure className="flex flex-col gap-3">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label={
            peak >= 0
              ? `Mensajes de clientes por hora. La hora con más mensajes es las ${peak}:00, con ${fmt(max)}.`
              : "Mensajes de clientes por hora. Todavía no hay mensajes."
          }
          onPointerMove={(e) => setHover(pointerIndex(e, 24, L + slot / 2, R + slot / 2))}
          onPointerLeave={() => setHover(null)}
        >
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="stroke-zinc-600" strokeWidth={1} />
          {values.map((v, i) => {
            const top = H - B - h(v);
            const active = i === peak || i === hover;
            return (
              <g key={i}>
                {/* a taller invisible target than the bar itself */}
                <rect x={cx(i) - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
                {v > 0 ? (
                  <path
                    d={`M${cx(i) - barW / 2} ${H - B} V${top + 4} Q${cx(i) - barW / 2} ${top} ${cx(i) - barW / 2 + 4} ${top} H${cx(i) + barW / 2 - 4} Q${cx(i) + barW / 2} ${top} ${cx(i) + barW / 2} ${top + 4} V${H - B} Z`}
                    className={active ? "fill-limetext" : "fill-zinc-700"}
                  />
                ) : (
                  <rect x={cx(i) - barW / 2} y={H - B - 2} width={barW} height={2} rx={1} className="fill-zinc-700" />
                )}
              </g>
            );
          })}
          {peak >= 0 && (
            <text x={cx(peak)} y={H - B - h(max) - 8} textAnchor="middle" className="fill-white text-[11px] font-medium tabular-nums">
              {fmt(max)}
            </text>
          )}
          {[0, 3, 6, 9, 12, 15, 18, 21].map((hr) => (
            <text key={hr} x={cx(hr)} y={H - 6} textAnchor="middle" className="fill-muted text-[11px] tabular-nums">
              {hr}h
            </text>
          ))}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-xl shadow-black/30"
            style={{
              left: `${(cx(hover) / W) * 100}%`,
              transform: `translateX(${hover > 12 ? "calc(-100% - 8px)" : "8px"})`,
            }}
          >
            <p className="font-medium text-white">
              {String(hover).padStart(2, "0")}:00 – {String((hover + 1) % 24).padStart(2, "0")}:00
            </p>
            <p className="tabular-nums text-muted">
              {fmt(values[hover])} {values[hover] === 1 ? "mensaje" : "mensajes"}
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Mensajes de clientes por hora</caption>
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <th>{i}:00</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// One bar split into parts that add up to the whole, each with its count and share.
export function SplitBar({ parts }: { parts: { label: string; value: number; tone: "lime" | "neutral" }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  return (
    <figure className="flex flex-col gap-4">
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-raised"
        role="img"
        aria-label={parts.map((p) => `${p.label}: ${fmt(p.value)}`).join(", ")}
      >
        {total > 0 &&
          parts
            .filter((p) => p.value > 0)
            .map((p) => (
              <span
                key={p.label}
                title={`${p.label}: ${fmt(p.value)}`}
                className={p.tone === "lime" ? "bg-lime" : "bg-zinc-400"}
                style={{ width: `${(p.value / total) * 100}%` }}
              />
            ))}
      </div>
      <ul className="flex flex-col gap-2.5">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-3 text-sm">
            <span className={`size-2.5 rounded-full ${p.tone === "lime" ? "bg-lime" : "bg-zinc-400"}`} aria-hidden />
            <span className="flex-1 text-muted">{p.label}</span>
            <span className="tabular-nums text-white">{fmt(p.value)}</span>
            <span className="w-12 text-right tabular-nums text-muted">
              {total > 0 ? `${Math.round((p.value / total) * 100)} %` : "—"}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
