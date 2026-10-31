// One outline icon set for the whole panel (24px grid, 1.6 stroke). Never use emoji or text glyphs as icons.
const PATHS = {
  home: "M3.5 10.8 12 3.8l8.5 7V19a1.2 1.2 0 0 1-1.2 1.2H15v-5.7H9v5.7H4.7A1.2 1.2 0 0 1 3.5 19Z",
  chat: "M4.5 5h15a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-8.2L7 19.8v-3.3H4.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  bot: "M12 3.5v2.8M7.5 8.3h9a3 3 0 0 1 3 3v5.2a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-5.2a3 3 0 0 1 3-3Zm1.8 5.2h.01m5.4 0h.01",
  user: "M12 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6ZM4.5 20.2a7.5 7.5 0 0 1 15 0",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6Zm5-1.8 4.2 4.2",
  filter: "M4 6h16M7 12h10m-7 6h4",
  chevron: "m6 9 6 6 6-6",
  chevronRight: "m9 6 6 6-6 6",
  arrowLeft: "M19 12H5m6-6-6 6 6 6",
  arrowRight: "M5 12h14m-6-6 6 6-6 6",
  x: "M6 6l12 12M18 6 6 18",
  check: "m5 12.5 4.5 4.5L19 7.5",
  pause: "M9 5.5v13m6-13v13",
  play: "M8 5.5v13l10.5-6.5Z",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Zm0-13.5v5l3 2",
  calendar: "M5 5.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1ZM4 10h16M8.5 3.5v4m7-4v4",
  tag: "M3.8 12.4V4.8a1 1 0 0 1 1-1h7.6l8 8a1 1 0 0 1 0 1.4l-7.2 7.2a1 1 0 0 1-1.4 0ZM8.3 8.3h.01",
  file: "M14 3.5H7.5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V7ZM14 3.5V7h3.5M9.5 12h5m-5 3h5",
  upload: "M12 15.5V4.5m0 0L7.5 9M12 4.5 16.5 9M4.5 15v3.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V15",
  trash: "M5 7h14M10 7V4.8a.8.8 0 0 1 .8-.8h2.4a.8.8 0 0 1 .8.8V7m-7.5 0 .7 12a1 1 0 0 0 1 1h5.6a1 1 0 0 0 1-1l.7-12",
  plug: "M9 3.5v4m6-4v4M6.5 7.5h11v3.8a5.5 5.5 0 0 1-11 0Zm5.5 8.8v4.2",
  brain:
    "M9.5 4A3.5 3.5 0 0 0 6 7.5a3.5 3.5 0 0 0-1.5 6A3.5 3.5 0 0 0 9.5 19 2.5 2.5 0 0 0 12 16.5v-11A2.5 2.5 0 0 0 9.5 4Zm5 0A3.5 3.5 0 0 1 18 7.5a3.5 3.5 0 0 1 1.5 6 3.5 3.5 0 0 1-5 5.5 2.5 2.5 0 0 1-2.5-2.5",
  chip: "M8 6.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 16V8A1.5 1.5 0 0 1 8 6.5Zm2.5 3h3v3h-3ZM9.5 3.5v3m5-3v3m-5 11v3m5-3v3M3.5 9.5h3m-3 5h3m11-5h3m-3 5h3",
  external: "M14 4.5h5.5V10M19.5 4.5l-8 8M18 14v4a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 18V8a1.5 1.5 0 0 1 1.5-1.5H10",
  verified: "m8.5 12 2.5 2.5 4.5-5M12 3l2.2 1.7 2.8-.1.9 2.6 2.3 1.6-.8 2.7.8 2.7-2.3 1.6-.9 2.6-2.8-.1L12 21l-2.2-1.7-2.8.1-.9-2.6-2.3-1.6.8-2.7-.8-2.7 2.3-1.6.9-2.6 2.8.1Z",
  logout: "M14 4.5H6.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H14M10 12h10m-3.5-3.5L20 12l-3.5 3.5",
  alert: "M12 4 2.8 19.5h18.4ZM12 10v4.5m0 2.5h.01",
  sun: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2.5v2m0 15v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2.5 12h2m15 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z",
  monitor: "M4.5 5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 20h6m-3-4v4",
  dots: "M12 6.4a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Zm0 6.7a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Zm0 6.7a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z",
  edit: "M4.5 19.5h4L19 9a2.1 2.1 0 0 0-3-3L5.5 16.5ZM14 8l3 3",
  eye: "M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12Zm9.5 2.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z",
  eyeOff: "M4 4l16 16M10 5.7A9.8 9.8 0 0 1 12 5.5c5.9 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.4 7.4A15.700 15.700 0 0 0 2.5 12s3.6 6.5 9.5 6.5c1.5 0 2.800-.4 4-.9M9.900 9.900a2.800 2.800 0 0 0 4 4",
  lock: "M7.5 11V8a4.500 4.500 0 0 1 9 0v3M6.500 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z",
  shield: "M12 3.500 5 6v5.500c0 4.200 2.900 7.500 7 9 4.100-1.500 7-4.800 7-9V6Z",
  idcard: "M4.5 6h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM8.5 12.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM5.8 15.5c.5-1.3 1.6-2 2.7-2s2.2.7 2.7 2M13.5 10h4M13.5 13.5h3",
  users: "M9 11a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM3 19.500a6 6 0 0 1 12 0M16.500 11a2.700 2.700 0 1 0 0-5.400M17.500 14.400a5.500 5.500 0 0 1 3.500 5.100",
  userPlus: "M9.500 11a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400ZM3.500 19.500a6 6 0 0 1 12 0M19 7.500v6M16 10.500h6",
  folder: "M3.500 7a1.500 1.500 0 0 1 1.500-1.500h4l2 2.200h7.500A1.500 1.500 0 0 1 20 9.200V17a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17Z",
  plus: "M12 5v14M5 12h14",
  instagram: "M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5ZM12 15.8a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Zm5.2-9.5h.01",
  settings: "M4 8h8m4 0h4M4 16h4m4 0h8M14 5.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5ZM10 13.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5Z",
  calendarDays: "M5 5.500h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1ZM4 10h16M8.500 3.500v4m7-4v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01",
  grip: "M9 7.400a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800Zm6 0a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800ZM9 12.900a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800Zm6 0a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800ZM9 18.400a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800Zm6 0a.9.9 0 1 0 0-1.800.9.9 0 0 0 0 1.800Z",
  spark: "M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3l-1.9-5.5L4.5 10.9 10.1 9Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-[18px]" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

// Drawn empty state for the inbox: a conversation thread with one reply on its way. Uses the panel's own tones.
export function InboxIllustration({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <rect x="8" y="10" width="92" height="40" rx="12" className="fill-art" />
      <rect x="22" y="23" width="52" height="5" rx="2.5" className="fill-artline" />
      <rect x="22" y="33" width="34" height="5" rx="2.5" className="fill-artline" />
      <path d="M26 50v10l12-10Z" className="fill-art" />
      <rect x="60" y="58" width="92" height="40" rx="12" className="fill-lime" />
      <rect x="76" y="71" width="52" height="5" rx="2.5" className="fill-onlime" opacity=".55" />
      <rect x="76" y="81" width="30" height="5" rx="2.5" className="fill-onlime" opacity=".55" />
      <path d="M134 98v10l-12-10Z" className="fill-lime" />
    </svg>
  );
}

export function BotsIllustration({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <rect x="36" y="30" width="88" height="62" rx="16" className="fill-art" />
      <rect x="77" y="12" width="6" height="18" rx="3" className="fill-artline" />
      <circle cx="80" cy="12" r="6" className="fill-lime" />
      <circle cx="60" cy="58" r="8" className="fill-artdark" />
      <circle cx="100" cy="58" r="8" className="fill-artdark" />
      <circle cx="62" cy="58" r="3" className="fill-lime" />
      <circle cx="102" cy="58" r="3" className="fill-lime" />
      <rect x="64" y="76" width="32" height="4" rx="2" className="fill-artline" />
    </svg>
  );
}

export function TagsIllustration({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <path d="M56 32h26a8 8 0 0 1 5.7 2.3l32 32a8 8 0 0 1 0 11.4l-26 26a8 8 0 0 1-11.4 0l-32-32A8 8 0 0 1 48 64V40a8 8 0 0 1 8-8Z" className="fill-art" transform="rotate(-14 80 60) translate(14 -10)" />
      <path d="M56 32h26a8 8 0 0 1 5.7 2.3l32 32a8 8 0 0 1 0 11.4l-26 26a8 8 0 0 1-11.4 0l-32-32A8 8 0 0 1 48 64V40a8 8 0 0 1 8-8Z" className="fill-lime" />
      <circle cx="66" cy="48" r="6" className="fill-artdark" />
      <rect x="80" y="62" width="24" height="5" rx="2.5" className="fill-onlime" opacity=".55" transform="rotate(45 92 64)" />
    </svg>
  );
}

export function ContactsIllustration({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <circle cx="44" cy="44" r="14" className="fill-art" />
      <path d="M18 92a26 26 0 0 1 52 0Z" className="fill-art" />
      <circle cx="116" cy="44" r="14" className="fill-art" />
      <path d="M90 92a26 26 0 0 1 52 0Z" className="fill-art" />
      <circle cx="80" cy="36" r="18" className="fill-lime" />
      <path d="M46 98a34 34 0 0 1 68 0Z" className="fill-lime" />
      <circle cx="74" cy="34" r="2.5" className="fill-onlime" />
      <circle cx="86" cy="34" r="2.5" className="fill-onlime" />
    </svg>
  );
}

export function TrendIllustration({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <rect x="20" y="98" width="120" height="4" rx="2" className="fill-artline" />
      <path d="M24 88 56 58l26 14 54-50v76H24Z" className="fill-art" />
      <path d="m24 88 32-30 26 14 54-50" className="stroke-lime" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="136" cy="22" r="7" className="fill-lime" />
    </svg>
  );
}

export function RhythmIllustration({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <rect x="20" y="98" width="120" height="4" rx="2" className="fill-artline" />
      <rect x="30" y="68" width="20" height="26" rx="5" className="fill-art" />
      <rect x="58" y="44" width="20" height="50" rx="5" className="fill-art" />
      <rect x="86" y="20" width="20" height="74" rx="5" className="fill-lime" />
      <rect x="114" y="56" width="20" height="38" rx="5" className="fill-art" />
    </svg>
  );
}

export function SplitIllustration({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <circle cx="80" cy="56" r="38" strokeWidth="18" className="stroke-art" />
      <path d="M80 18a38 38 0 0 1 33 57" strokeWidth="18" className="stroke-lime" />
    </svg>
  );
}

export function BotBarsIllustration({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} fill="none" aria-hidden>
      <circle cx="30" cy="30" r="10" className="fill-lime" />
      <rect x="48" y="23" width="92" height="14" rx="7" className="fill-lime" />
      <circle cx="30" cy="56" r="10" className="fill-artline" />
      <rect x="48" y="49" width="62" height="14" rx="7" className="fill-art" />
      <circle cx="30" cy="82" r="10" className="fill-artline" />
      <rect x="48" y="75" width="38" height="14" rx="7" className="fill-art" />
    </svg>
  );
}

// A PDF drawn as a file: a page with its corner folded, lines of text and the red PDF label. It stands for a document
// that can be downloaded.
export function PdfIllustration({ className = "h-20 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 80" className={className} fill="none" aria-hidden>
      <path d="M6 6a4 4 0 0 1 4-4h31l17 17v55a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z" fill="#f4f5f7" />
      <path d="M41 2v13a4 4 0 0 0 4 4h13Z" fill="#d6d9df" />
      <rect x="14" y="26" width="30" height="3" rx="1.5" fill="#c4c8d0" />
      <rect x="14" y="33" width="36" height="3" rx="1.5" fill="#c4c8d0" />
      <rect x="14" y="40" width="26" height="3" rx="1.5" fill="#c4c8d0" />
      <rect x="2" y="48" width="42" height="20" rx="4" fill="#e5484d" />
      <text x="23" y="62.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="12.5" fontWeight="700" fill="#ffffff">
        PDF
      </text>
    </svg>
  );
}
