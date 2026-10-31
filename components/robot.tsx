// The brand's character, whole body, drawn on a 520 wide canvas. The hi-* classes only move inside the hero's scene;
// anywhere else it simply stands still. `inHand` is drawn in front of its right hand.
export function Robot({ inHand }: { inHand?: React.ReactNode }) {
  return (
    <g className="hi-bot">
      <path d="M260 56V24" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-ink" />
      <circle cx="260" cy="18" r="13" className="fill-ink hi-antenna" />

      {/* Legs */}
      <rect x="208" y="340" width="42" height="104" rx="18" className="fill-ink" />
      <rect x="270" y="340" width="42" height="104" rx="18" className="fill-ink" />
      <rect x="192" y="432" width="66" height="36" rx="18" className="fill-ink" />
      <rect x="262" y="432" width="66" height="36" rx="18" className="fill-ink" />

      {/* Waving arm */}
      <g className="hi-wave">
        <path d="M176 226 104 176" fill="none" strokeWidth="30" strokeLinecap="round" className="stroke-ink" />
        <circle cx="100" cy="172" r="23" className="fill-ink" />
      </g>
      {/* Arm holding Instagram */}
      <path d="M344 226 392 276" fill="none" strokeWidth="30" strokeLinecap="round" className="stroke-ink" />

      {/* Body */}
      <rect x="236" y="150" width="48" height="30" className="fill-ink" />
      <rect x="168" y="172" width="184" height="184" rx="46" className="fill-ink" />
      <rect x="205" y="206" width="110" height="74" rx="20" className="fill-lime" />
      <circle cx="236" cy="243" r="8" className="fill-onlime" />
      <circle cx="260" cy="243" r="8" className="fill-onlime" />
      <circle cx="284" cy="243" r="8" className="fill-onlime" />
      <rect x="226" y="302" width="68" height="10" rx="5" className="fill-lime" opacity=".45" />

      {/* Head */}
      <rect x="160" y="84" width="24" height="52" rx="12" className="fill-ink" />
      <rect x="336" y="84" width="24" height="52" rx="12" className="fill-ink" />
      <rect x="174" y="50" width="172" height="118" rx="40" className="fill-ink" />
      <circle cx="226" cy="100" r="16" className="fill-lime hi-eye" />
      <circle cx="294" cy="100" r="16" className="fill-lime hi-eye" />
      <path d="M238 132q22 18 44 0" fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-lime" />

      {inHand}
    </g>
  );
}
