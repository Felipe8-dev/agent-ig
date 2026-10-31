"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const STEPS = [
  { x: 0, w: 128, label: "1. Conecta", cls: "hs-step1" },
  { x: 136, w: 128, label: "2. Enséñale", cls: "hs-step2" },
  { x: 272, w: 128, label: "3. Responde", cls: "hs-step3" },
];

// The landing's one authored moment: the price typed into the bot travels into its answer on Instagram, which is the
// product's promise (it only answers with what you told it). Every element's resting state is the finished scene, and
// the keyframes in globals.css only rewind it, so reduced motion simply removes the animation.
export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="hs relative mx-auto w-full max-w-xl" data-paused={paused || offscreen ? "" : undefined}>
      <svg
        viewBox="0 0 520 590"
        className="w-full overflow-visible font-sans"
        role="img"
        aria-label="Animación: conectas tu Instagram, le escribes al bot los precios de tu negocio y lo activas. Cuando un cliente pregunta por DM cuánto cuesta la torta de chocolate, el bot responde con el precio que le enseñaste, $65.000."
      >
        <defs>
          <linearGradient id="hs-ig" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".3" stopColor="#fa7e1e" />
            <stop offset=".6" stopColor="#d62976" />
            <stop offset="1" stopColor="#4f5bd5" />
          </linearGradient>
          <filter id="hs-shadow" x="-40%" y="-20%" width="180%" height="150%">
            <feDropShadow dx="-6" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".35" />
          </filter>
        </defs>

        {/* The three steps, lit in turn */}
        <g fontSize="15" fontWeight="600">
          {STEPS.map((s) => (
            <g key={s.label}>
              <rect x={s.x} y="0" width={s.w} height="34" rx="17" className="fill-ink" opacity=".1" />
              <rect x={s.x} y="0" width={s.w} height="34" rx="17" className={`fill-ink ${s.cls}`} />
              <text x={s.x + s.w / 2} y="22" textAnchor="middle" className="fill-ink">
                {s.label}
              </text>
              <text x={s.x + s.w / 2} y="22" textAnchor="middle" className={`fill-lime ${s.cls}`}>
                {s.label}
              </text>
            </g>
          ))}
        </g>

        {/* The bot's setup */}
        <g>
          <rect x="0.5" y="62.5" width="316" height="440" rx="20" className="fill-panel stroke-line" />
          <text x="22" y="98" fontSize="18" fontWeight="600" className="fill-white">
            Tu bot
          </text>

          <rect x="22" y="116" width="272" height="60" rx="14" className="fill-raised" />
          <circle cx="50" cy="146" r="16" fill="url(#hs-ig)" />
          <text x="76" y="143" fontSize="14" fontWeight="600" className="fill-white">
            @dulcehogar
          </text>
          <text x="76" y="161" fontSize="13" className="fill-muted hs-wait">
            Sin conectar
          </text>
          <text x="76" y="161" fontSize="13" className="fill-limetext hs-connected">
            Conectada
          </text>

          <text x="22" y="208" fontSize="14" fontWeight="600" className="fill-muted">
            Sobre tu negocio
          </text>
          <rect x="22" y="220" width="272" height="164" rx="14" className="fill-ink stroke-line" />
          <g fontSize="15" className="fill-white">
            <text x="36" y="250" className="hs-line1">Pastelería en Medellín.</text>
            <text x="36" y="282" className="hs-line2">Torta de chocolate:</text>
            <rect x="36" y="293" width="90" height="28" rx="8" className="fill-lime hs-fact" />
            <text x="46" y="313" fontWeight="700" className="fill-onlime hs-fact">$65.000</text>
            <text x="36" y="350" className="hs-line3">Domicilio: $8.000.</text>
          </g>

          <rect x="22" y="404" width="272" height="72" rx="14" className="fill-raised" />
          <text x="38" y="436" fontSize="14" fontWeight="600" className="fill-white">
            Responder DMs
          </text>
          <text x="38" y="456" fontSize="12.5" className="fill-muted">
            automáticamente
          </text>
          <rect x="168" y="428" width="46" height="26" rx="13" className="fill-lime" />
          <rect x="168" y="428" width="46" height="26" rx="13" className="fill-artline hs-off" />
          <circle cx="201" cy="441" r="10" className="fill-onlime hs-knob" />
        </g>

        {/* Instagram, on the customer's side */}
        <g filter="url(#hs-shadow)">
          <rect x="222" y="54" width="298" height="536" rx="38" className="fill-ink" />
          <rect x="222.5" y="54.5" width="297" height="535" rx="37.5" className="stroke-artline" fill="none" />
        </g>
        <g className="hs-phone">
          <rect x="340" y="68" width="62" height="8" rx="4" className="fill-raised" />
          <circle cx="258" cy="112" r="19" fill="url(#hs-ig)" />
          <text x="288" y="108" fontSize="15" fontWeight="600" className="fill-white">
            dulcehogar
          </text>
          <circle cx="292" cy="122" r="4" className="fill-lime" />
          <text x="302" y="127" fontSize="13" className="fill-muted">
            Bot activo
          </text>
          <path d="M222 144h298" className="stroke-line" />

          <g className="hs-ask">
            <rect x="240" y="166" width="224" height="66" rx="18" className="fill-raised" />
            <text fontSize="15" className="fill-white">
              <tspan x="256" y="193">¿Cuánto cuesta la torta</tspan>
              <tspan x="256" y="215">de chocolate?</tspan>
            </text>
          </g>

          <g className="hs-typing">
            <rect x="436" y="248" width="66" height="36" rx="18" className="fill-raised" />
            <circle cx="455" cy="266" r="4" className="fill-muted hs-dot" />
            <circle cx="469" cy="266" r="4" className="fill-muted hs-dot hs-dot2" />
            <circle cx="483" cy="266" r="4" className="fill-muted hs-dot hs-dot3" />
          </g>

          <g className="hs-answer">
            <rect x="262" y="248" width="240" height="114" rx="18" className="fill-lime" />
            <text fontSize="15" fontWeight="500" className="fill-onlime">
              <tspan x="278" y="276">¡Hola! La torta de 8</tspan>
              <tspan x="278" y="298">porciones cuesta</tspan>
              <tspan x="278" y="320" fontWeight="700">$65.000.</tspan>
              <tspan x="278" y="342">¿Para qué fecha la quieres?</tspan>
            </text>
          </g>
          <text x="502" y="382" fontSize="12.5" textAnchor="end" className="fill-muted hs-answered">
            Respondió tu bot · 2 s
          </text>

          <rect x="240" y="522" width="262" height="42" rx="21" className="stroke-line" fill="none" />
          <text x="260" y="548" fontSize="14" className="fill-muted">
            Enviar mensaje...
          </text>
        </g>

        {/* The fact itself, on its way from the setup to the answer */}
        <g className="hs-travel">
          <rect x="36" y="293" width="90" height="28" rx="8" className="fill-lime" />
          <text x="46" y="313" fontSize="15" fontWeight="700" className="fill-onlime">
            $65.000
          </text>
        </g>
      </svg>

      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Reanudar animación" : "Pausar animación"}
        className="absolute bottom-0 left-0 grid size-9 place-items-center rounded-full bg-ink text-lime transition hover:bg-zinc-800 motion-reduce:hidden"
      >
        <Icon name={paused ? "play" : "pause"} className="size-4" />
      </button>
    </div>
  );
}
