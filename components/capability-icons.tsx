import { ClaudeLogo, GeminiLogo, GroqLogo, InstagramLogo, OpenAiLogo } from "./brand-logos";

// Looping drawings for the strip under the hero, one per promise. The motion lives in globals.css (.cap-*).

// The real Instagram mark with a verified-business tick popping in.
export function BusinessIcon() {
  return (
    <span className="relative block size-14">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <linearGradient id="cap-ig" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#feda75" />
          <stop offset=".3" stopColor="#fa7e1e" />
          <stop offset=".6" stopColor="#d62976" />
          <stop offset="1" stopColor="#4f5bd5" />
        </linearGradient>
      </svg>
      <InstagramLogo className="cap-lift size-14 [fill:url(#cap-ig)]" />
      <span className="cap-badge absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-lime text-ink ring-4 ring-ink">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m3.500 8.500 3 3 6-7" />
        </svg>
      </span>
    </span>
  );
}

// Groq, the free model, with a soft pulse showing it is already on.
export function FreeAiIcon() {
  return (
    <span className="relative grid size-14 place-items-center rounded-2xl bg-[#f55036]">
      <span className="cap-ping absolute inset-0 rounded-2xl bg-[#f55036]" />
      <GroqLogo className="relative size-8 text-white" />
    </span>
  );
}

// The providers you can bring a key for, taking turns.
export function ProvidersIcon() {
  const logos = [
    { name: "OpenAI", el: <OpenAiLogo className="size-7 text-white" />, bg: "bg-[#10a37f]" },
    { name: "Claude", el: <ClaudeLogo className="size-7 text-white" />, bg: "bg-[#d97757]" },
    { name: "Gemini", el: <GeminiLogo className="size-7 text-white" />, bg: "bg-[#4285f4]" },
  ];
  return (
    <span className="flex gap-2">
      {logos.map((l, i) => (
        <span
          key={l.name}
          title={l.name}
          className={`cap-hop cap-hop-${i} grid size-14 place-items-center rounded-2xl ${l.bg}`}
        >
          {l.el}
        </span>
      ))}
    </span>
  );
}

// A voice note playing.
export function VoiceIcon() {
  return (
    <span className="grid size-14 place-items-center rounded-2xl bg-lime text-ink">
      <svg viewBox="0 0 48 48" className="cap-icon size-10" fill="none" stroke="currentColor" strokeWidth="4.500" strokeLinecap="round" aria-hidden>
        {[
          [8, 8],
          [16, 18],
          [24, 28],
          [32, 18],
          [40, 8],
        ].map(([x, h], i) => (
          <path key={x} d={`M${x} ${24 - h / 2}v${h}`} className={`cap-bar cap-bar-${i}`} />
        ))}
      </svg>
    </span>
  );
}
