"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { TagFolder, TagItem } from "@/lib/tags";
import { applyTag, removeTag } from "../actions";

// The tags section of a customer's sheet: the tags this person has, and the ones already made that can be added
// with one click. Tags are only created in the Etiquetas module, so every tag has one name and one place.
export function TagPicker({
  conversationId,
  tags,
  folders,
  appliedIds,
}: {
  conversationId: string;
  tags: TagItem[];
  folders: TagFolder[];
  appliedIds: string[];
}) {
  const [applied, setApplied] = useOptimistic(appliedIds, (cur, change: { id: string; on: boolean }) =>
    change.on ? [...cur, change.id] : cur.filter((x) => x !== change.id),
  );
  const [, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");

  const byId = new Map(tags.map((t) => [t.id, t]));
  const on = applied.map((id) => byId.get(id)).filter((t): t is TagItem => Boolean(t));
  const needle = term.trim().toLowerCase();
  const available = tags.filter((t) => !applied.includes(t.id) && (!needle || t.name.toLowerCase().includes(needle)));
  const known = new Set(folders.map((f) => f.id));
  const groups = [
    ...folders.map((f) => ({ key: f.id, name: f.name, items: available.filter((t) => t.folder_id === f.id) })),
    { key: "loose", name: folders.length ? "Sin carpeta" : "", items: available.filter((t) => !t.folder_id || !known.has(t.folder_id)) },
  ].filter((g) => g.items.length > 0);

  function toggle(tag: TagItem, next: boolean) {
    start(async () => {
      setApplied({ id: tag.id, on: next });
      await (next ? applyTag(conversationId, tag.id) : removeTag(conversationId, tag.id));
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
                  onClick={() => toggle(t, false)}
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
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white ring-1 ring-line transition hover:bg-raised"
        >
          <Icon name={open ? "x" : "plus"} className="size-3.5" />
          {open ? "Cerrar" : "Agregar etiqueta"}
        </button>
      )}

      {open && tags.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl bg-raised p-3.5">
          {tags.length > 6 && (
            <label className="flex items-center gap-2 rounded-lg bg-panel px-2.5 ring-1 ring-line">
              <Icon name="search" className="size-3.5 text-muted" />
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Buscar etiqueta"
                aria-label="Buscar etiqueta"
                className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500"
              />
            </label>
          )}
          {groups.length > 0 ? (
            groups.map((g) => (
              <div key={g.key} className="flex flex-col gap-1.5">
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
                        onClick={() => toggle(t, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-panel px-2.5 py-1.5 text-xs text-zinc-200 ring-1 ring-line transition hover:text-white hover:ring-zinc-600"
                      >
                        <Icon name="plus" className="size-3 text-muted" />
                        {t.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted">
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
