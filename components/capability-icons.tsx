// Small looping drawings for the strip under the hero, one per promise. The motion lives in globals.css (.cap-*).
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" className="cap-icon size-14 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

// An Instagram-style camera with its "verified business" tick popping in.
export function BusinessIcon() {
  return (
    <Frame>
      <rect x="7" y="9" width="30" height="30" rx="9" />
      <circle cx="22" cy="24" r="7" className="cap-lens" />
      <circle cx="30.5" cy="15.5" r="1.6" fill="currentColor" stroke="none" />
      <g className="cap-badge">
        <circle cx="37" cy="37" r="8" fill="currentColor" stroke="none" />
        <path d="m33.5 37 2.5 2.5 4.5-5" className="stroke-ink" strokeWidth="2.2" />
      </g>
    </Frame>
  );
}

// A chip with a spark in the middle and current running through its pins.
export function FreeAiIcon() {
  return (
    <Frame>
      <rect x="12" y="12" width="24" height="24" rx="6" />
      {[17, 24, 31].map((p, i) => (
        <g key={p} className={`cap-pin cap-pin-${i}`}>
          <path d={`M${p} 12V6M${p} 42v-6`} />
          <path d={`M12 ${p}H6M42 ${p}h-6`} />
        </g>
      ))}
      <path d="M24 17c.8 4.200 2.800 6.200 7 7-4.200.8-6.200 2.800-7 7-.8-4.200-2.800-6.200-7-7 4.200-.8 6.200-2.800 7-7Z" fill="currentColor" stroke="none" className="cap-spark" />
    </Frame>
  );
}

// A key with the three other providers circling it.
export function ProvidersIcon() {
  return (
    <Frame>
      <g className="cap-orbit">
        <circle cx="24" cy="24" r="20" strokeDasharray="3 6" opacity=".45" strokeWidth="1.8" />
        <circle cx="24" cy="4" r="3.4" fill="currentColor" stroke="none" />
        <circle cx="41.300" cy="34" r="3.4" fill="currentColor" stroke="none" />
        <circle cx="6.700" cy="34" r="3.4" fill="currentColor" stroke="none" />
      </g>
      <g className="cap-key">
        <circle cx="18.500" cy="24" r="5" />
        <path d="M23.500 24H34m-3.500 0v4M34 24v3" />
      </g>
    </Frame>
  );
}

// A voice note playing.
export function VoiceIcon() {
  return (
    <Frame>
      {[
        [6, 8],
        [15, 18],
        [24, 28],
        [33, 18],
        [42, 8],
      ].map(([x, h], i) => (
        <path key={x} d={`M${x} ${24 - h / 2 - 3}v${h + 6}`} strokeWidth="4" className={`cap-bar cap-bar-${i}`} />
      ))}
    </Frame>
  );
}
