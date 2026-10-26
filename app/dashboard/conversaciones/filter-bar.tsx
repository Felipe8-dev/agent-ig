"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";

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

// One button beside the search box. It opens a panel with the filters grouped by category, each folded
// until the person opens it, so nothing is listed under the search bar.
export function FilterBar({ groups, clearAllHref }: { groups: FilterGroup[]; clearAllHref: string }) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The option that is on, per category, except the "everything" option whose label is the default.
  const current = (g: FilterGroup) => g.options.find((o) => o.active && !/^(Todas?|Todo)$/.test(o.label));
  const activeCount = groups.filter((g) => current(g)).length;

  function toggleSection(key: string) {
    setTerm("");
    setSection((cur) => (cur === key ? null : key));
  }

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="filter-panel"
        aria-label={activeCount ? `Filtros, ${activeCount} activos` : "Filtros"}
        className={`relative grid size-[42px] place-items-center rounded-lg border transition ${
          open || activeCount
            ? "border-lime/60 bg-raised text-white"
            : "border-line bg-panel text-muted hover:border-zinc-600 hover:text-white"
        }`}
      >
        <Icon name="filter" className="size-[18px]" />
        {activeCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid size-[18px] place-items-center rounded-full bg-lime text-[11px] font-semibold leading-none text-ink">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id="filter-panel"
          className="absolute right-0 top-12 z-20 flex max-h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-y-auto rounded-xl border border-line bg-panel shadow-2xl shadow-black/50"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-medium">Filtrar por</span>
            {activeCount > 0 && (
              <Link
                href={clearAllHref}
                onClick={() => setOpen(false)}
                className="text-xs text-muted transition hover:text-white"
              >
                Limpiar filtros
              </Link>
            )}
          </div>

          {groups.map((g) => {
            const expanded = section === g.key;
            const picked = current(g);
            const needle = term.trim().toLowerCase();
            const options = g.options.filter((o) => !expanded || !needle || o.label.toLowerCase().includes(needle));
            return (
              <div key={g.key} className="border-b border-line/60 last:border-b-0">
                <button
                  type="button"
                  onClick={() => toggleSection(g.key)}
                  aria-expanded={expanded}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm transition hover:bg-raised/60"
                >
                  <Icon name={g.icon} className="size-4 text-muted" />
                  <span className="flex-1">{g.label}</span>
                  {picked && <span className="max-w-[9rem] truncate text-xs text-lime">{picked.label}</span>}
                  <Icon name="chevron" className={`size-3.5 text-muted transition ${expanded ? "rotate-180" : ""}`} />
                </button>

                {expanded && (
                  <div className="flex flex-col pb-2">
                    {g.searchable && (
                      <label className="mx-3 mb-1 flex items-center gap-2 rounded-lg bg-ink px-2.5">
                        <Icon name="search" className="size-3.5 text-muted" />
                        <input
                          autoFocus
                          value={term}
                          onChange={(e) => setTerm(e.target.value)}
                          placeholder={`Buscar ${g.label.toLowerCase()}`}
                          aria-label={`Buscar ${g.label.toLowerCase()}`}
                          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
                        />
                      </label>
                    )}
                    <ul className="flex max-h-48 flex-col overflow-y-auto px-1.5">
                      {options.map((o) => (
                        <li key={o.label + o.href}>
                          <Link
                            href={o.href}
                            onClick={() => setOpen(false)}
                            className={`flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition hover:bg-raised ${
                              o.active ? "text-white" : "text-zinc-300"
                            }`}
                          >
                            <span className="truncate">{o.label}</span>
                            {o.active && <Icon name="check" className="size-4 text-lime" />}
                          </Link>
                        </li>
                      ))}
                      {options.length === 0 && (
                        <li className="px-2.5 py-2 text-sm text-muted">
                          {g.options.length === 0 ? (g.empty ?? "Sin opciones.") : "Ninguna coincide con tu búsqueda."}
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
