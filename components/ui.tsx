import Link from "next/link";
import { Icon } from "./icons";

export const field =
  "w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] placeholder:text-zinc-500 outline-none transition hover:border-zinc-600 focus:border-limetext focus:ring-4 focus:ring-limetext/15";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-lime px-4 py-2.5 text-sm font-semibold text-onlime transition hover:bg-lime-dim disabled:cursor-not-allowed disabled:opacity-60";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-panel px-4 py-2.5 text-sm font-medium text-white transition hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-60";

export const card = "rounded-xl border border-line bg-panel";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-lime text-onlime">
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
          <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
          <circle cx="8.5" cy="10.5" r="1.3" className="fill-lime" />
          <circle cx="12" cy="10.5" r="1.3" className="fill-lime" />
          <circle cx="15.5" cy="10.5" r="1.3" className="fill-lime" />
        </svg>
      </span>
      <span>
        Agent<span className="text-limetext">IG</span>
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
    return <img src={src} alt={name} className={`${size} shrink-0 rounded-full object-cover ring-1 ring-line`} />;
  }
  return (
    <span
      className={`${size} grid shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold uppercase text-limetext ring-1 ring-line`}
    >
      {name.replace(/^@/, "").slice(0, 1)}
    </span>
  );
}

// A visible state tag: the theme's lime when the bot answers, a quiet neutral when it does not.
export function StatusPill({ active, on = "Activo", off = "Pausado" }: { active: boolean; on?: string; off?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        active ? "bg-lime/20 text-limetext ring-lime/50" : "bg-raised text-muted ring-line"
      }`}
    >
      <span className={`size-1.5 rounded-full ${active ? "bg-lime" : "bg-zinc-600"}`} />
      {active ? on : off}
    </span>
  );
}

// Tags share one neutral look: their colour carries no meaning, so it is not used.
export function Tag({ name, children }: { name: string; children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-raised px-2 py-1 text-xs text-zinc-200">
      <span className="size-1.5 rounded-full bg-lime" />
      {name}
      {children}
    </span>
  );
}

// A dropdown that looks like the other fields: native behaviour (keyboard, mobile pickers), custom chevron.
export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${field} cursor-pointer appearance-none pr-11 [&>option]:bg-panel [&>option]:text-white ${className}`}
      >
        {children}
      </select>
      <Icon name="chevron" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}
