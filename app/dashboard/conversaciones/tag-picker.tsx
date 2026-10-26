"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { TagFolder, TagItem } from "@/lib/tags";
import { applyTag, removeTag } from "../actions";

const WIDTH = 352; // 22rem

// The tags section of a customer's sheet: the tags this person has, and a window that opens right there with every
// tag already made, to add them with one click. Tags are only created in the Etiquetas module, so every tag has one
// name and one place.
export function TagPicker({
  conversationId,
  tags,
  folders,
  appliedIds,
  onChange,
}: {
  conversationId: string;
  tags: TagItem[];
  folders: TagFolder[];
  appliedIds: string[];
  /** Called once a tag was added or removed, so a sheet that holds its own copy of the data can read it again. */
  onChange?: () => void;
}) {
  // Kept in state (not optimistic): a sheet that is not re-rendered by the server would otherwise snap back to the old tags.
  const [applied, setApplied] = useState(appliedIds);
  const [, start] = useTransition();
  const [at, setAt] = useState<{ left: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const [term, setTerm] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const open = at !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setAt(null);
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // Opens the window next to the button, kept inside the screen: below it when there is room, above otherwise.
  function toggle() {
    if (open) return setAt(null);
    const r = button.current?.getBoundingClientRect();
    if (!r) return;
    const margin = 12;
    const width = Math.min(WIDTH, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(r.left, window.innerWidth - width - margin));
    const below = window.innerHeight - r.bottom - margin;
    const above = r.top - margin;
    setTerm("");
    if (below >= 280 || below >= above) setAt({ left, top: r.bottom + 8, maxHeight: Math.min(448, below - 8) });
    else setAt({ left, bottom: window.innerHeight - r.top + 8, maxHeight: Math.min(448, above - 8) });
  }

  const byId = new Map(tags.map((t) => [t.id, t]));
  const on = applied.map((id) => byId.get(id)).filter((t): t is TagItem => Boolean(t));
  const needle = term.trim().toLowerCase();
  const available = tags.filter((t) => !applied.includes(t.id) && (!needle || t.name.toLowerCase().includes(needle)));
  const known = new Set(folders.map((f) => f.id));
  const groups = [
    ...folders.map((f) => ({ key: f.id, name: f.name, items: available.filter((t) => t.folder_id === f.id) })),
    { key: "loose", name: folders.length ? "Sin carpeta" : "", items: available.filter((t) => !t.folder_id || !known.has(t.folder_id)) },
  ].filter((g) => g.items.length > 0);

  function toggleTag(tag: TagItem, next: boolean) {
    const before = applied;
    setApplied(next ? [...before, tag.id] : before.filter((x) => x !== tag.id));
    start(async () => {
      try {
        await (next ? applyTag(conversationId, tag.id) : removeTag(conversationId, tag.id));
        onChange?.();
      } catch {
        setApplied(before);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {on.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {on.map((t) => (
            <li key={t.id}>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-lime/15 py-1 pl-2.5 pr-1.5 text-xs font-medium text-limetext ring-1 ring-lime/30">
                {t.name}
                <button
                  type="button"
                  onClick={() => toggleTag(t, false)}
                  aria-label={`Quitar ${t.name}`}
                  className="grid size-4 place-items-center rounded-full transition hover:bg-lime/25"
                >
                  <Icon name="x" className="size-3" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Esta persona no tiene etiquetas.</p>
      )}

      {tags.length === 0 ? (
        <Link
          href="/dashboard/etiquetas"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-limetext ring-1 ring-line transition hover:bg-raised"
        >
          <Icon name="tag" className="size-3.5" /> Aún no hay etiquetas: créalas en Etiquetas
        </Link>
      ) : (
        <button
          ref={button}
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white ring-1 transition hover:bg-raised ${
            open ? "bg-raised ring-limetext" : "ring-line"
          }`}
        >
          <Icon name="plus" className="size-3.5" /> Agregar etiqueta
        </button>
      )}

      {open && at && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Agregar etiqueta"
          style={{ left: at.left, top: at.top, bottom: at.bottom, maxHeight: at.maxHeight, width: Math.min(WIDTH, window.innerWidth - 24) }}
          className="fixed z-50 flex flex-col gap-4 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-panel p-4 shadow-2xl shadow-black/50"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Agregar etiqueta</p>
            <button
              type="button"
              onClick={() => setAt(null)}
              aria-label="Cerrar"
              className="grid size-7 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
            >
              <Icon name="x" className="size-4" />
            </button>
          </div>

          <label className="flex items-center gap-2 rounded-xl bg-raised px-3">
            <Icon name="search" className="size-4 text-muted" />
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar etiqueta"
              aria-label="Buscar etiqueta"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500"
            />
          </label>

          {groups.length > 0 ? (
            groups.map((g) => (
              <div key={g.key} className="flex flex-col gap-2">
                {g.name && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Icon name="folder" className="size-3.5" /> {g.name}
                  </p>
                )}
                <ul className="flex flex-wrap gap-1.5">
                  {g.items.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => toggleTag(t, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-raised px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-lime/15 hover:text-limetext"
                      >
                        <Icon name="plus" className="size-3.5 text-muted" />
                        {t.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <p className="py-4 text-center text-sm text-muted">
              {needle ? "Ninguna etiqueta coincide." : "Ya le pusiste todas las etiquetas que tienes."}
            </p>
          )}

          <Link href="/dashboard/etiquetas" className="inline-flex w-fit items-center gap-1.5 text-xs text-muted transition hover:text-limetext">
            ¿Falta una? Créala en Etiquetas <Icon name="arrowRight" className="size-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
