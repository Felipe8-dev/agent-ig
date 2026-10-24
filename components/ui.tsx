import Link from "next/link";

export const field =
  "w-full rounded-xl border border-line bg-panel px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-lime/70 focus:ring-2 focus:ring-lime/20";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-lime-dim disabled:opacity-50";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-medium text-white transition hover:border-zinc-600 disabled:opacity-50";

export const card = "rounded-2xl border border-line bg-panel";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-lime text-ink">
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
          <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
          <circle cx="8.5" cy="10.5" r="1.3" className="fill-lime" />
          <circle cx="12" cy="10.5" r="1.3" className="fill-lime" />
          <circle cx="15.5" cy="10.5" r="1.3" className="fill-lime" />
        </svg>
      </span>
      <span>
        Agent<span className="text-lime">IG</span>
      </span>
    </Link>
  );
}

export function InstagramIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Avatar({ src, name, size = "size-10" }: { src?: string | null; name: string; size?: string }) {
  if (src) {
    // Instagram CDN URLs are signed and short-lived, so next/image optimization would cache stale links.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} className={`${size} shrink-0 rounded-full object-cover ring-2 ring-lime`} />;
  }
  return (
    <span
      className={`${size} grid shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-lime ring-1 ring-line`}
    >
      {name.replace(/^@/, "").slice(0, 1)}
    </span>
  );
}

export function StatusPill({ active, on = "Activo", off = "Pausado" }: { active: boolean; on?: string; off?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-lime/10 text-lime" : "bg-raised text-muted"
      }`}
    >
      <span className={`size-1.5 rounded-full ${active ? "bg-lime" : "bg-zinc-600"}`} />
      {active ? on : off}
    </span>
  );
}

const TAG_COLORS = [
  "bg-lime/15 text-lime",
  "bg-sky-400/15 text-sky-300",
  "bg-amber-400/15 text-amber-300",
  "bg-rose-400/15 text-rose-300",
  "bg-violet-400/15 text-violet-300",
  "bg-emerald-400/15 text-emerald-300",
];

// Stable color per tag name, so a tag looks the same everywhere without storing a color.
export function tagColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TAG_COLORS[h % TAG_COLORS.length];
}

export function Tag({ name, children }: { name: string; children?: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${tagColor(name)}`}>
      {name}
      {children}
    </span>
  );
}
