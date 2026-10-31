import { Robot } from "./robot";
import { ScenePlayer } from "./scene-player";

const CHATS = [
  { ask: "¿Cuánto cuesta?", askX: 0, askY: 18, askW: 170, reply: "$65.000", replyX: 44, replyY: 68, replyW: 104, n: 1 },
  { ask: "¿Hacen envíos?", askX: 352, askY: 18, askW: 168, reply: "Sí, en Medellín", replyX: 364, replyY: 68, replyW: 156, n: 2 },
  { ask: "¿A qué hora abren?", askX: 0, askY: 346, askW: 190, reply: "Abrimos a las 9:00", replyX: 0, replyY: 396, replyW: 190, n: 3 },
];

function Bubble({ x, y, w, text, kind, cls }: { x: number; y: number; w: number; text: string; kind: "ask" | "reply"; cls: string }) {
  return (
    <g className={cls}>
      <rect x={x} y={y} width={w} height="44" rx="22" className={kind === "ask" ? "fill-[#fff]" : "fill-ink"} />
      <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize="17" fontWeight="600" className={kind === "ask" ? "fill-ink" : "fill-lime"}>
        {text}
      </text>
    </g>
  );
}

// The hero's promise as one picture: the bot holds your Instagram and answers its DMs until the unread count hits zero.
// Rests on the finished frame; the keyframes in globals.css only rewind it.
export function HeroInstagram() {
  return (
    <ScenePlayer className="hi" buttonClassName="bottom-2 right-2">
      <svg
        viewBox="0 0 520 510"
        className="w-full overflow-visible font-sans"
        role="img"
        aria-label="Animación: un robot sostiene el icono de Instagram. Llegan tres mensajes de clientes y el contador sin responder sube a tres. El robot contesta cada uno, saludando con el brazo, y el contador baja hasta quedar todo respondido."
      >
        <defs>
          <linearGradient id="hi-ig" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".28" stopColor="#fa7e1e" />
            <stop offset=".55" stopColor="#d62976" />
            <stop offset=".8" stopColor="#962fbf" />
            <stop offset="1" stopColor="#4f5bd5" />
          </linearGradient>
          </defs>

        <ellipse cx="260" cy="474" rx="110" ry="12" className="fill-ink" opacity=".14" />

        <Robot
          inHand={
            <>
              {/* Instagram, small, in its hand */}
              <rect x="382" y="228" width="104" height="104" rx="28" fill="url(#hi-ig)" />
              <g fill="none" stroke="#fff" strokeWidth="8">
                <rect x="400" y="246" width="68" height="68" rx="20" />
                <circle cx="434" cy="280" r="16" />
              </g>
              <circle cx="453" cy="261" r="5" fill="#fff" />

              {/* Unread count */}
              <g fontSize="20" fontWeight="700" textAnchor="middle">
                <circle cx="486" cy="228" r="21" className="fill-[#ff3040] hi-badge" />
                <text x="486" y="235" className="fill-[#fff] hi-n1">1</text>
                <text x="486" y="235" className="fill-[#fff] hi-n2">2</text>
                <text x="486" y="235" className="fill-[#fff] hi-n3">3</text>
                <circle cx="486" cy="228" r="21" className="fill-ink hi-done" />
                <path d="m477 228 7 7 11-13" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-lime hi-done" />
              </g>
            </>
          }
        />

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
