"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { useInbox } from "./inbox-shell";

export type FilterOption = { label: string; href: string; active: boolean };
export type FilterGroup = {
  key: string;
  label: string;
  icon: IconName;
  options: FilterOption[];
  // Long sets (tags) get their own search box.
  searchable?: boolean;
  empty?: string;
};
export type QuickFilter = { label: string; href: string; active: boolean };

// What the person just chose, shown at once while the server still computes the new list.
type Intent = { groups: Record<string, string | null>; quick?: boolean } | null;

const button =
  "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition whitespace-nowrap";
const EVERYTHING = /^(Todas?|Todos?)$/;

// The inbox's top bar: one dropdown per category, a quick toggle for what needs a reply, and a way to clear.
export function FilterBar({
  groups,
  quick,
  clearAllHref,
  className = "",
}: {
  groups: FilterGroup[];
  quick: QuickFilter;
  clearAllHref: string;
  className?: string;
}) {
  const router = useRouter();
  const { pending: isPending, run } = useInbox();
  const [intent, setIntent] = useState<Intent>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Navigates inside a transition so the bar answers instantly; modified clicks still open a new tab.
  function go(e: React.MouseEvent, href: string, next: Intent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(null);
    setIntent(next);
    run(() => router.push(href));
  }

  const pendingIntent = isPending ? intent : null;
  // The chosen option of a category, ignoring the "everything" option whose label is the default.
  const chosen = (g: FilterGroup): string | null => {
    if (pendingIntent && g.key in pendingIntent.groups) return pendingIntent.groups[g.key];
    return g.options.find((o) => o.active && !EVERYTHING.test(o.label))?.label ?? null;
  };
  const quickActive = pendingIntent?.quick ?? quick.active;
  const anyActive = quickActive || groups.some((g) => chosen(g));

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label="Filtrar conversaciones"
      aria-busy={isPending}
      className={`relative flex shrink-0 flex-wrap items-center gap-2 ${className}`}
    >
      {groups.map((g) => {
        const picked = chosen(g);
        const isOpen = open === g.key;
        const needle = term.trim().toLowerCase();
        const options = g.options.filter((o) => !needle || o.label.toLowerCase().includes(needle));
        return (
          <div key={g.key} className="relative">
            <button
              type="button"
              onClick={() => {
                setTerm("");
                setOpen(isOpen ? null : g.key);
              }}
              aria-expanded={isOpen}
              aria-controls={`filter-${g.key}`}
              className={`${button} ${
                picked || isOpen
                  ? "border-limetext/60 bg-raised text-white"
                  : "border-line bg-panel text-zinc-300 hover:border-zinc-600 hover:text-white"
              }`}
            >
              <Icon name={g.icon} className="size-4 text-muted" />
              {picked ? (
                <span>
                  {g.label}: <span className="text-limetext">{picked}</span>
                </span>
              ) : (
                g.label
              )}
              <Icon name="chevron" className={`size-3.5 text-muted transition ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <div
                id={`filter-${g.key}`}
                className="absolute left-0 top-11 z-30 flex w-64 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl shadow-black/50"
              >
                {g.searchable && (
                  <label className="flex items-center gap-2 border-b border-line px-3">
                    <Icon name="search" className="size-4 text-muted" />
                    <input
                      autoFocus
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      placeholder={`Buscar ${g.label.toLowerCase()}`}
                      aria-label={`Buscar ${g.label.toLowerCase()}`}
                      className="h-10 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                    />
                  </label>
                )}
                <ul className="flex max-h-64 flex-col overflow-y-auto p-1.5">
                  {options.map((o) => {
                    // Picking the active tag again clears it; picking "everything" clears the category.
                    const clears = EVERYTHING.test(o.label) || (g.searchable && o.active);
                    const selected = pendingIntent && g.key in pendingIntent.groups
                      ? pendingIntent.groups[g.key] === o.label || (!pendingIntent.groups[g.key] && EVERYTHING.test(o.label))
                      : o.active;
                    return (
                      <li key={o.label + o.href}>
                        <Link
                          href={o.href}
                          onClick={(e) => go(e, o.href, { groups: { [g.key]: clears ? null : o.label } })}
                          className={`flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition hover:bg-raised ${
                            selected ? "text-white" : "text-zinc-300"
                          }`}
                        >
                          <span className="truncate">{o.label}</span>
                          {selected && <Icon name="check" className="size-4 text-limetext" />}
                        </Link>
                      </li>
                    );
                  })}
                  {options.length === 0 && (
                    <li className="px-2.5 py-3 text-sm text-muted">
                      {g.options.length === 0 ? (g.empty ?? "Sin opciones.") : "Ninguna coincide con tu búsqueda."}
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        );
      })}

      <Link
        href={quick.href}
        onClick={(e) => go(e, quick.href, { groups: { estado: quick.active ? null : quick.label }, quick: !quick.active })}
        aria-pressed={quickActive}
        className={`${button} ${
          quickActive
            ? "border-limetext/60 bg-raised text-white"
            : "border-line bg-panel text-zinc-300 hover:border-zinc-600 hover:text-white"
        }`}
      >
        {quickActive && <span className="size-1.5 rounded-full bg-lime" />}
        {quick.label}
      </Link>

      {anyActive && (
        <Link
          href={clearAllHref}
          onClick={(e) =>
            go(e, clearAllHref, {
              groups: Object.fromEntries(groups.map((g) => [g.key, null])),
              quick: false,
            })
          }
          className="inline-flex h-9 items-center gap-1.5 px-2 text-sm text-muted transition hover:text-white"
        >
          <Icon name="x" className="size-3.5" /> Limpiar
        </Link>
      )}

      {isPending && (
        <>
          <span className="ml-auto inline-flex items-center gap-2 text-xs text-muted" role="status">
            <Spinner className="size-3.5 text-limetext" /> Actualizando…
          </span>
          <span className="absolute inset-x-0 bottom-[-1px] h-0.5 overflow-hidden" aria-hidden>
            <span className="block h-full w-1/3 animate-[slide_1s_ease-in-out_infinite] bg-lime" />
          </span>
        </>
      )}
    </div>
  );
}
