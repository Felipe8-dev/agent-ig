"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { Dropdown } from "@/components/dropdown";
import { Icon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { field } from "@/components/ui";
import type { TagFolder, TagItem } from "@/lib/tags";
import { addTag, applyTag, removeTag } from "../actions";

// The tags section of a customer's sheet: what this chat has, every tag already made (one click puts it on),
// and a way to make a new one without leaving the chat. A tag used here is the same tag on any other chat.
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
  const [creating, startCreate] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const byId = new Map(tags.map((t) => [t.id, t]));
  const on = applied.map((id) => byId.get(id)).filter((t): t is TagItem => Boolean(t));
  const needle = term.trim().toLowerCase();
  const available = tags.filter((t) => !applied.includes(t.id) && (!needle || t.name.toLowerCase().includes(needle)));
  const groups = [
    ...folders.map((f) => ({ key: f.id, name: f.name, items: available.filter((t) => t.folder_id === f.id) })),
    { key: "loose", name: folders.length ? "Sin carpeta" : "", items: available.filter((t) => !t.folder_id || !folders.some((f) => f.id === t.folder_id)) },
  ].filter((g) => g.items.length > 0);

  function toggle(tag: TagItem, next: boolean) {
    start(async () => {
      setApplied({ id: tag.id, on: next });
      await (next ? applyTag(conversationId, tag.id) : removeTag(conversationId, tag.id));
    });
  }

  function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError(null);
    startCreate(async () => {
      const res = await addTag(conversationId, undefined, data);
      if (res?.error) return setError(res.error);
      form.current?.reset();
      setTerm("");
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
        <p className="text-sm text-muted">Este chat no tiene etiquetas.</p>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white ring-1 ring-line transition hover:bg-raised"
      >
        <Icon name={open ? "x" : "plus"} className="size-3.5" />
        {open ? "Cerrar" : "Agregar etiqueta"}
      </button>

      {open && (
        <div className="flex flex-col gap-4 rounded-xl bg-raised p-3.5">
          {tags.length > 0 ? (
            <div className="flex flex-col gap-3">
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
            </div>
          ) : (
            <p className="text-xs text-muted">Aún no tienes etiquetas. Crea la primera aquí abajo.</p>
          )}

          <form ref={form} onSubmit={create} className="flex flex-col gap-2.5">
            <p className="text-xs font-medium text-white">Crear una nueva</p>
            <input
              name="name"
              required
              maxLength={30}
              aria-label="Nombre de la etiqueta nueva"
              placeholder="Ej: cliente VIP, pedido, reclamo"
              className={`${field} py-2`}
            />
            {folders.length > 0 && (
              <Dropdown
                name="folder_id"
                label="Carpeta"
                defaultValue=""
                options={[{ value: "", label: "Sin carpeta" }, ...folders.map((f) => ({ value: f.id, label: f.name }))]}
              />
            )}
            <button
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-lime px-3 py-2 text-sm font-semibold text-onlime transition hover:bg-lime-dim disabled:opacity-60"
            >
              {creating ? <Spinner /> : <Icon name="plus" className="size-4" />} Crear y agregar
            </button>
            {error && (
              <p role="alert" className="flex items-start gap-1.5 text-xs text-red-400">
                <Icon name="alert" className="mt-0.5 size-3.5 shrink-0" /> {error}
              </p>
            )}
            <p className="text-xs text-muted">Si ya existe una con ese nombre, se usa la misma.</p>
          </form>
        </div>
      )}
    </div>
  );
}
