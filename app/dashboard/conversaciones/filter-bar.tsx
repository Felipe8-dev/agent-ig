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
export type ActiveFilter = { label: string; group: string; clearHref: string };

// Filters are grouped by category and folded: only the category buttons show until the person opens one.
export function FilterBar({
  groups,
  active,
  clearAllHref,
}: {
  groups: FilterGroup[];
  active: ActiveFilter[];
  clearAllHref: string;
}) {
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

  const group = groups.find((g) => g.key === open);
  const needle = term.trim().toLowerCase();
  const options = group?.options.filter((o) => !needle || o.label.toLowerCase().includes(needle)) ?? [];

  function toggle(key: string) {
    setTerm("");
    setOpen((cur) => (cur === key ? null : key));
  }

  return (
    <div ref={root} className="relative flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Filtrar conversaciones">
        {groups.map((g) => {
          const isActive = active.some((a) => a.group === g.key);
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => toggle(g.key)}
              aria-expanded={open === g.key}
              aria-controls={`filter-${g.key}`}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition ${
                open === g.key
                  ? "bg-raised text-white"
                  : isActive
                    ? "bg-raised text-lime"
                    : "text-muted hover:bg-raised/60 hover:text-white"
              }`}
            >
              <Icon name={g.icon} className="size-3.5" />
              {g.label}
              <Icon name="chevron" className={`size-3 transition ${open === g.key ? "rotate-180" : ""}`} />
            </button>
          );
        })}
      </div>

      {group && (
        <div
          id={`filter-${group.key}`}
          className="absolute inset-x-0 top-9 z-20 flex max-h-72 flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl shadow-black/50"
        >
          {group.searchable && (
            <label className="flex items-center gap-2 border-b border-line px-3">
              <Icon name="search" className="size-4 text-muted" />
              <input
                autoFocus
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder={`Buscar ${group.label.toLowerCase()}`}
                aria-label={`Buscar ${group.label.toLowerCase()}`}
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
              />
            </label>
          )}
          <ul className="flex flex-col overflow-y-auto p-1.5">
            {options.map((o) => (
              <li key={o.label + o.href}>
                <Link
                  href={o.href}
                  onClick={() => setOpen(null)}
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
              <li className="px-2.5 py-3 text-sm text-muted">
                {group.options.length === 0 ? (group.empty ?? "Sin opciones.") : "Ninguna coincide con tu búsqueda."}
              </li>
            )}
          </ul>
        </div>
      )}

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {active.map((a) => (
            <Link
              key={a.group}
              href={a.clearHref}
              className="group inline-flex h-7 items-center gap-1.5 rounded-md bg-raised pl-2.5 pr-1.5 text-xs text-white"
              aria-label={`Quitar filtro ${a.label}`}
            >
              {a.label}
              <Icon name="x" className="size-3.5 text-muted transition group-hover:text-white" />
            </Link>
          ))}
          {active.length > 1 && (
            <Link href={clearAllHref} className="px-1 text-xs text-muted transition hover:text-white">
              Limpiar todo
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
