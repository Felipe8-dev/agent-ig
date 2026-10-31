import { ScenePlayer } from "./scene-player";

const CHATS = [
  { ask: "¿Cuánto cuesta?", askX: 6, askY: 34, askW: 176, reply: "$65.000", replyX: 96, replyY: 86, replyW: 106, n: 1 },
  { ask: "¿Hacen envíos?", askX: 336, askY: 172, askW: 178, reply: "Sí, en Medellín", replyX: 348, replyY: 224, replyW: 166, n: 2 },
  { ask: "¿A qué hora abren?", askX: 0, askY: 400, askW: 204, reply: "Abrimos a las 9:00", replyX: 44, replyY: 452, replyW: 204, n: 3 },
];

function Bubble({ x, y, w, text, kind, cls }: { x: number; y: number; w: number; text: string; kind: "ask" | "reply"; cls: string }) {
  return (
    <g className={cls}>
      <rect x={x} y={y} width={w} height="44" rx="22" className={kind === "ask" ? "fill-[#fff]" : "fill-ink"} />
      <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize="18" fontWeight="600" className={kind === "ask" ? "fill-ink" : "fill-lime"}>
        {text}
      </text>
    </g>
  );
}

// The hero's promise as one picture: customers' DMs land on Instagram and the unread count falls to zero by itself.
// Rests on the finished frame; the keyframes in globals.css only rewind it.
export function HeroInstagram() {
  return (
    <ScenePlayer className="hi" buttonClassName="bottom-2 right-2">
      <svg
        viewBox="0 0 520 510"
        className="w-full overflow-visible font-sans"
        role="img"
        aria-label="Animación: al icono de Instagram llegan tres mensajes de clientes y el contador de mensajes sin responder sube a tres. Un bot contesta cada uno y el contador baja hasta quedar todo respondido. A su lado, un pequeño robot representa a tu bot."
      >
        <defs>
          <linearGradient id="hi-ig" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".28" stopColor="#fa7e1e" />
            <stop offset=".55" stopColor="#d62976" />
            <stop offset=".8" stopColor="#962fbf" />
            <stop offset="1" stopColor="#4f5bd5" />
          </linearGradient>
          <filter id="hi-shadow" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="18" stdDeviation="20" floodColor="#2b3a00" floodOpacity=".4" />
          </filter>
        </defs>

        {/* Instagram */}
        <g filter="url(#hi-shadow)">
          <rect x="140" y="130" width="240" height="240" rx="62" fill="url(#hi-ig)" />
        </g>
        <g fill="none" stroke="#fff" strokeWidth="18">
          <rect x="182" y="172" width="156" height="156" rx="44" />
          <circle cx="260" cy="250" r="38" />
        </g>
        <circle cx="303" cy="207" r="11" fill="#fff" />

        {/* The bot working the account: blinks while idle, perks up with each reply. */}
        <g className="hi-bot">
          <path d="M412 322v-24" strokeWidth="7" strokeLinecap="round" className="stroke-ink" />
          <circle cx="412" cy="292" r="10" className="fill-ink hi-antenna" />
          <rect x="342" y="338" width="16" height="36" rx="8" className="fill-ink" />
          <rect x="466" y="338" width="16" height="36" rx="8" className="fill-ink" />
          <rect x="352" y="318" width="120" height="92" rx="28" className="fill-ink" />
          <circle cx="388" cy="358" r="11" className="fill-lime hi-eye" />
          <circle cx="436" cy="358" r="11" className="fill-lime hi-eye" />
          <path d="M398 384q14 12 28 0" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-lime" />
        </g>

        {/* Unread count */}
        <g fontSize="24" fontWeight="700" textAnchor="middle">
          <circle cx="372" cy="138" r="26" className="fill-[#ff3040] hi-badge" />
          <text x="372" y="147" className="fill-[#fff] hi-n1">1</text>
          <text x="372" y="147" className="fill-[#fff] hi-n2">2</text>
          <text x="372" y="147" className="fill-[#fff] hi-n3">3</text>
          <circle cx="372" cy="138" r="26" className="fill-ink hi-done" />
          <path d="m361 138 8 8 14-16" fill="none" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-lime hi-done" />
        </g>

        {CHATS.map((c) => (
          <g key={c.n}>
            <Bubble x={c.askX} y={c.askY} w={c.askW} text={c.ask} kind="ask" cls={`hi-ask${c.n}`} />
            <Bubble x={c.replyX} y={c.replyY} w={c.replyW} text={c.reply} kind="reply" cls={`hi-reply${c.n}`} />
          </g>
        ))}
      </svg>
    </ScenePlayer>
  );
}
