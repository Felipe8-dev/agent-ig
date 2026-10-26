"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { PopMenu, type MenuItem } from "@/components/pop-menu";
import { Spinner } from "@/components/spinner";
import { field } from "@/components/ui";
import type { TagFolder, TagItem } from "@/lib/tags";
import {
  type ActionState,
  createFolder,
  createTag,
  deleteFolder,
  deleteTag,
  moveTag,
  renameFolder,
  renameTag,
} from "../actions";

// Which list is shown: every tag, the loose ones, or one folder.
type View = "all" | "loose" | string;
type Editing = { kind: "tag" | "folder"; id: string } | null;
type Pending = { kind: "tag" | "folder"; id: string; name: string; count: number } | null;

// The tags module. Folders on the left, the tags of the chosen folder on the right. To file a tag, drag it onto a
// folder (or use its menu, which also works on a phone). Tags dropped on "Sin carpeta" come out of their folder.
export function TagsBoard({
  tags,
  folders,
  foldersReady,
}: {
  tags: TagItem[];
  folders: TagFolder[];
  foldersReady: boolean;
}) {
  const [view, setView] = useState<View>("all");
  const [term, setTerm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [editing, setEditing] = useState<Editing>(null);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState<Pending>(null);
  const [newFolder, setNewFolder] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const tagForm = useRef<HTMLFormElement>(null);
  const folderForm = useRef<HTMLFormElement>(null);

  // A moved tag changes folder on screen at once; the server confirms it a moment later.
  const [shown, setShown] = useOptimistic(tags, (cur, move: { id: string; folder_id: string | null }) =>
    cur.map((t) => (t.id === move.id ? { ...t, folder_id: move.folder_id } : t)),
  );

  const known = new Set(folders.map((f) => f.id));
  const isLoose = (t: TagItem) => !t.folder_id || !known.has(t.folder_id);
  const inFolder = (id: string) => shown.filter((t) => t.folder_id === id);
  const looseTags = shown.filter(isLoose);
  const current =
    view === "all" ? shown : view === "loose" ? looseTags : inFolder(view);
  const needle = term.trim().toLowerCase();
  const visible = current.filter((t) => !needle || t.name.toLowerCase().includes(needle));
  const folder = folders.find((f) => f.id === view);
  const title = view === "all" ? "Todas las etiquetas" : view === "loose" ? "Sin carpeta" : (folder?.name ?? "Etiquetas");

  function run(action: () => Promise<ActionState | void>, after?: () => void) {
    setError(null);
    start(async () => {
      const res = await action();
      if (res && res.error) return setError(res.error);
      after?.();
    });
  }

  function move(tagId: string, folderId: string | null) {
    const tag = shown.find((t) => t.id === tagId);
    if (!tag || (tag.folder_id ?? null) === folderId) return;
    setError(null);
    start(async () => {
      setShown({ id: tagId, folder_id: folderId });
      const res = await moveTag(tagId, folderId);
      if (res?.error) setError(res.error);
    });
  }

  function commitRename() {
    if (!editing) return;
    const { kind, id } = editing;
    run(() => (kind === "tag" ? renameTag(id, draft) : renameFolder(id, draft)), () => setEditing(null));
  }

  function tagMenu(t: TagItem): MenuItem[] {
    return [
      {
        label: "Renombrar",
        icon: "edit",
        onSelect: () => {
          setEditing({ kind: "tag", id: t.id });
          setDraft(t.name);
        },
      },
      ...folders
        .filter((f) => f.id !== t.folder_id)
        .map((f) => ({ label: `Mover a ${f.name}`, icon: "folder" as const, onSelect: () => move(t.id, f.id) })),
      ...(!isLoose(t) ? [{ label: "Sacar de la carpeta", icon: "x" as const, onSelect: () => move(t.id, null) }] : []),
      {
        label: "Eliminar",
        icon: "trash",
        danger: true,
        onSelect: () => setConfirm({ kind: "tag", id: t.id, name: t.name, count: t.count }),
      },
    ];
  }

  // A row in the folder list: it selects the view and is a drop target for tags.
  function navRow(key: View, label: string, icon: "tag" | "folder" | "x", count: number, menu?: MenuItem[], dropTo?: string | null) {
    const active = view === key;
    const droppable = dropTo !== undefined;
    const hot = droppable && over === key;
    return (
      <li
        key={key}
        onDragOver={droppable ? (e) => { e.preventDefault(); setOver(key); } : undefined}
        onDragLeave={droppable ? () => setOver((o) => (o === key ? null : o)) : undefined}
        onDrop={
          droppable
            ? (e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) move(id, dropTo);
              }
            : undefined
        }
        className={`flex items-center gap-1 rounded-xl transition ${
          hot ? "bg-lime/20 ring-2 ring-limetext" : active ? "bg-raised" : "hover:bg-raised/60"
        }`}
      >
        {editing?.kind === "folder" && editing.id === key ? (
          <span className="flex min-w-0 flex-1 p-1.5">
            <RenameInput value={draft} onChange={setDraft} onSubmit={commitRename} onCancel={() => setEditing(null)} label="Nuevo nombre de la carpeta" />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setView(key)}
            aria-current={active ? "true" : undefined}
            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left text-sm"
          >
            <Icon name={icon} className={`size-[18px] shrink-0 ${active ? "text-limetext" : "text-muted"}`} />
            <span className={`flex-1 truncate ${active ? "font-medium" : ""}`}>{label}</span>
            <span className="text-xs tabular-nums text-muted">{count}</span>
          </button>
        )}
        {menu && <PopMenu label={`Opciones de ${label}`} items={menu} className="mr-1 size-8" />}
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-950/40 px-4 py-3 text-sm text-red-300">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
      {!foldersReady && (
        <p className="flex items-start gap-2 rounded-xl bg-panel p-3 text-sm text-muted">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          Para usar carpetas falta aplicar la migración 0005 en Supabase. Mientras tanto las etiquetas funcionan sueltas.
        </p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
        {/* Folders */}
        <aside className="flex flex-col gap-3 rounded-2xl bg-panel p-3">
          <ul className="flex flex-col gap-0.5" aria-label="Carpetas">
            {navRow("all", "Todas las etiquetas", "tag", shown.length)}
            {navRow("loose", "Sin carpeta", "x", looseTags.length, undefined, null)}
            {folders.map((f) =>
              navRow(
                f.id,
                f.name,
                "folder",
                inFolder(f.id).length,
                [
                  {
                    label: "Renombrar",
                    icon: "edit",
                    onSelect: () => {
                      setEditing({ kind: "folder", id: f.id });
                      setDraft(f.name);
                    },
                  },
                  {
                    label: "Eliminar carpeta",
                    icon: "trash",
                    danger: true,
                    onSelect: () => setConfirm({ kind: "folder", id: f.id, name: f.name, count: inFolder(f.id).length }),
                  },
                ],
                f.id,
              ),
            )}
          </ul>

          {newFolder ? (
            <form
              ref={folderForm}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                run(() => createFolder(undefined, data), () => {
                  folderForm.current?.reset();
                  setNewFolder(false);
                });
              }}
              className="flex items-center gap-1.5 p-1"
            >
              <input
                autoFocus
                name="name"
                required
                maxLength={30}
                placeholder="Nombre de la carpeta"
                aria-label="Nombre de la carpeta"
                className={`${field} min-w-0 py-2`}
              />
              <button disabled={busy} aria-label="Crear carpeta" className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-onlime transition hover:bg-lime-dim disabled:opacity-60">
                {busy ? <Spinner /> : <Icon name="check" className="size-4" />}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setNewFolder(true)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-raised hover:text-white"
            >
              <Icon name="plus" className="size-4" /> Nueva carpeta
            </button>
          )}
        </aside>

        {/* Tags of the chosen folder */}
        <section className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              {view !== "all" && <Icon name={view === "loose" ? "x" : "folder"} className="size-5 text-limetext" />}
              {title} <span className="text-sm font-normal text-muted">{current.length}</span>
            </h2>
            {current.length > 6 && (
              <label className="flex items-center gap-2 rounded-xl bg-raised px-3">
                <Icon name="search" className="size-4 text-muted" />
                <input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Buscar"
                  aria-label="Buscar etiqueta"
                  className="h-9 w-36 bg-transparent text-sm outline-none placeholder:text-zinc-500"
                />
              </label>
            )}
          </div>

          <form
            ref={tagForm}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              run(() => createTag(undefined, data), () => tagForm.current?.reset());
            }}
            className="flex gap-2"
          >
            {folder && <input type="hidden" name="folder_id" value={folder.id} />}
            <input
              name="name"
              required
              maxLength={30}
              placeholder={folder ? `Nueva etiqueta en ${folder.name}` : "Nueva etiqueta"}
              aria-label="Nombre de la etiqueta nueva"
              className={`${field} py-2.5`}
            />
            <button
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-onlime transition hover:bg-lime-dim disabled:opacity-60"
            >
              {busy ? <Spinner /> : <Icon name="plus" className="size-4" />} Crear
            </button>
          </form>

          {visible.length > 0 ? (
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((t) => {
                const owner = folders.find((f) => f.id === t.folder_id);
                const renaming = editing?.kind === "tag" && editing.id === t.id;
                return (
                  <li
                    key={t.id}
                    draggable={!renaming}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", t.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragging(t.id);
                    }}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    className={`group flex items-center gap-2 rounded-xl bg-raised py-2.5 pl-2 pr-1.5 transition ${
                      dragging === t.id ? "opacity-40" : ""
                    } ${renaming ? "" : "cursor-grab active:cursor-grabbing"}`}
                  >
                    {renaming ? (
                      <RenameInput value={draft} onChange={setDraft} onSubmit={commitRename} onCancel={() => setEditing(null)} label="Nuevo nombre de la etiqueta" />
                    ) : (
                      <>
                        <Icon name="grip" className="size-4 shrink-0 text-zinc-600 transition group-hover:text-muted" />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex items-center gap-2 truncate font-medium">
                            <span className="size-2 shrink-0 rounded-full bg-lime" aria-hidden />
                            <span className="truncate">{t.name}</span>
                          </span>
                          <span className="truncate text-xs text-muted">
                            {t.count} {t.count === 1 ? "chat" : "chats"}
                            {owner && view === "all" ? ` · ${owner.name}` : ""}
                          </span>
                        </span>
                        <PopMenu label={`Opciones de ${t.name}`} items={tagMenu(t)} className="size-8" />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Icon name="tag" className="size-8 text-zinc-600" />
              <p className="font-medium">
                {needle
                  ? "Ninguna etiqueta coincide."
                  : view === "all"
                    ? "Aún no tienes etiquetas"
                    : "No hay etiquetas aquí"}
              </p>
              <p className="max-w-xs text-sm text-muted">
                {needle
                  ? "Prueba con otra palabra."
                  : view === "all"
                    ? "Crea la primera con el campo de arriba."
                    : "Arrastra una etiqueta a esta carpeta, o créala con el campo de arriba."}
              </p>
            </div>
          )}

          {folders.length > 0 && visible.length > 0 && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Icon name="grip" className="size-3.5" /> Arrastra una etiqueta hasta una carpeta de la izquierda para moverla.
            </p>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        pending={busy}
        title={confirm?.kind === "folder" ? "¿Eliminar esta carpeta?" : "¿Eliminar esta etiqueta?"}
        description={
          confirm?.kind === "folder" ? (
            <>
              Se eliminará la carpeta <strong className="font-medium text-white">{confirm.name}</strong>. Sus{" "}
              {confirm.count} {confirm.count === 1 ? "etiqueta queda" : "etiquetas quedan"} sin carpeta.
            </>
          ) : (
            <>
              Se eliminará <strong className="font-medium text-white">{confirm?.name}</strong> y se quitará de{" "}
              {confirm?.count ?? 0} {confirm?.count === 1 ? "chat" : "chats"}. No se puede deshacer.
            </>
          )
        }
        confirmLabel="Sí, eliminar"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const target = confirm;
          if (!target) return;
          run(
            async () => {
              if (target.kind === "tag") await deleteTag(target.id);
              else {
                await deleteFolder(target.id);
                if (view === target.id) setView("all");
              }
            },
            () => setConfirm(null),
          );
        }}
      />
    </div>
  );
}

function RenameInput({
  value,
  onChange,
  onSubmit,
  onCancel,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  label: string;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5">
      <input
        autoFocus
        value={value}
        maxLength={30}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmit();
          } else if (e.key === "Escape") onCancel();
        }}
        className={`${field} min-w-0 py-1.5`}
      />
      <button type="button" onClick={onSubmit} aria-label="Guardar nombre" className="grid size-8 shrink-0 place-items-center rounded-lg bg-lime text-onlime transition hover:bg-lime-dim">
        <Icon name="check" className="size-4" />
      </button>
      <button type="button" onClick={onCancel} aria-label="Cancelar" className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-panel hover:text-white">
        <Icon name="x" className="size-4" />
      </button>
    </span>
  );
}
