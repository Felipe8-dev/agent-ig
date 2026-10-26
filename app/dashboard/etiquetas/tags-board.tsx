"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog } from "@/components/dialog";
import { Dropdown } from "@/components/dropdown";
import { Icon } from "@/components/icons";
import { PopMenu, type MenuItem } from "@/components/pop-menu";
import { Spinner } from "@/components/spinner";
import { btnPrimary, btnSecondary, field } from "@/components/ui";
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

type Modal =
  | { type: "newTag" }
  | { type: "newFolder" }
  | { type: "editTag"; tag: TagItem }
  | { type: "moveTags"; ids: string[]; label: string; current: string | null }
  | { type: "renameFolder"; folder: TagFolder }
  | null;
type Pending = { kind: "tags" | "folder"; ids: string[]; name: string; count: number } | null;

// The tags module. A small search box on top; below it one panel with the title and the "new tag" button in its
// corner, the folders as tiles (the last one, dashed, makes a new folder), and the table of every tag. Tick tags to
// act on several at once; each row's menu edits it, files it in a folder or deletes it.
export function TagsBoard({
  tags,
  folders,
  foldersReady,
}: {
  tags: TagItem[];
  folders: TagFolder[];
  foldersReady: boolean;
}) {
  const [folderId, setFolderId] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [confirm, setConfirm] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const folderOf = (t: TagItem) => folders.find((f) => f.id === t.folder_id);
  const needle = term.trim().toLowerCase();
  const rows = tags.filter(
    (t) => (!folderId || t.folder_id === folderId) && (!needle || t.name.toLowerCase().includes(needle)),
  );
  const shownIds = rows.map((t) => t.id);
  const chosen = picked.filter((id) => shownIds.includes(id));
  const allChosen = rows.length > 0 && chosen.length === rows.length;
  const folderOptions = [{ value: "", label: "Sin carpeta" }, ...folders.map((f) => ({ value: f.id, label: f.name }))];
  const activeFolder = folders.find((f) => f.id === folderId);

  function run(action: () => Promise<ActionState | void>, done?: () => void) {
    setError(null);
    start(async () => {
      const res = await action();
      if (res && res.error) return setError(res.error);
      done?.();
    });
  }

  const close = () => {
    setModal(null);
    setError(null);
  };
  const submit = (e: React.FormEvent<HTMLFormElement>, action: (data: FormData) => Promise<ActionState | void>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(() => action(data), close);
  };

  function rowMenu(t: TagItem): MenuItem[] {
    return [
      { label: "Editar", icon: "edit", onSelect: () => setModal({ type: "editTag", tag: t }) },
      ...(folders.length > 0
        ? [
            {
              label: folderOf(t) ? "Cambiar de carpeta" : "Agregar a una carpeta",
              icon: "folder" as const,
              onSelect: () => setModal({ type: "moveTags", ids: [t.id], label: t.name, current: t.folder_id }),
            },
          ]
        : []),
      {
        label: "Eliminar",
        icon: "trash",
        danger: true,
        onSelect: () => setConfirm({ kind: "tags", ids: [t.id], name: t.name, count: t.count }),
      },
    ];
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block w-full max-w-[17rem]">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar por nombre de etiqueta"
          aria-label="Buscar por nombre de etiqueta"
          className={`${field} truncate py-2 pl-9`}
        />
      </label>

      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h1 className="text-2xl font-semibold">Etiquetas</h1>
          <button type="button" onClick={() => setModal({ type: "newTag" })} className={btnPrimary}>
            <Icon name="plus" className="size-4" /> Nueva etiqueta
          </button>
        </header>

        {/* Folders */}
        <ul className="grid gap-3 px-6 py-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Carpetas">
          {folders.map((f) => {
            const active = folderId === f.id;
            const count = tags.filter((t) => t.folder_id === f.id).length;
            return (
              <li
                key={f.id}
                className={`flex items-center rounded-xl border transition ${
                  active ? "border-limetext bg-raised ring-4 ring-limetext/10" : "border-line hover:border-zinc-600"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setFolderId(active ? null : f.id)}
                  aria-pressed={active}
                  title={active ? "Quitar el filtro" : `Ver solo ${f.name}`}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left"
                >
                  <Icon name="folder" className="size-6 shrink-0 text-limetext" />
                  <span className="truncate font-medium">{f.name}</span>
                  <span className="ml-auto text-xs tabular-nums text-muted">{count}</span>
                </button>
                <PopMenu
                  label={`Opciones de la carpeta ${f.name}`}
                  className="mr-2 size-8"
                  items={[
                    { label: "Renombrar", icon: "edit", onSelect: () => setModal({ type: "renameFolder", folder: f }) },
                    {
                      label: "Eliminar carpeta",
                      icon: "trash",
                      danger: true,
                      onSelect: () => setConfirm({ kind: "folder", ids: [f.id], name: f.name, count }),
                    },
                  ]}
                />
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setModal({ type: "newFolder" })}
              className="flex h-full min-h-14 w-full items-center gap-3 rounded-xl border border-dashed border-zinc-700 px-4 py-3 text-left text-muted transition hover:border-limetext hover:text-white"
            >
              <Icon name="plus" className="size-6 shrink-0" />
              <span className="font-medium">Nueva carpeta</span>
            </button>
          </li>
        </ul>

        {!foldersReady && (
          <p className="mx-6 mb-4 flex items-start gap-2 rounded-xl bg-raised p-3 text-sm text-muted">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
            Para usar carpetas falta aplicar la migración 0005 en Supabase. Mientras tanto las etiquetas funcionan sueltas.
          </p>
        )}
        {error && !modal && !confirm && (
          <p role="alert" className="mx-6 mb-4 flex items-start gap-2 rounded-xl bg-red-950/40 px-4 py-3 text-sm text-red-300">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        )}

        {/* What is ticked */}
        {chosen.length > 0 && (
          <div className="mx-6 mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-raised px-4 py-2.5 text-sm">
            <span className="font-medium">
              {chosen.length} {chosen.length === 1 ? "seleccionada" : "seleccionadas"}
            </span>
            {folders.length > 0 && (
              <button
                type="button"
                onClick={() => setModal({ type: "moveTags", ids: chosen, label: `${chosen.length} etiquetas`, current: null })}
                className="inline-flex items-center gap-1.5 text-muted transition hover:text-white"
              >
                <Icon name="folder" className="size-4" /> Agregar a una carpeta
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const sum = tags.filter((t) => chosen.includes(t.id)).reduce((n, t) => n + t.count, 0);
                setConfirm({ kind: "tags", ids: chosen, name: `${chosen.length} etiquetas`, count: sum });
              }}
              className="inline-flex items-center gap-1.5 text-red-400 transition hover:text-red-300"
            >
              <Icon name="trash" className="size-4" /> Eliminar
            </button>
            <button type="button" onClick={() => setPicked([])} className="ml-auto text-muted transition hover:text-white">
              Quitar selección
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-y border-line text-muted">
                <th className="w-14 py-3 pl-6">
                  <input
                    type="checkbox"
                    checked={allChosen}
                    onChange={() => setPicked(allChosen ? [] : shownIds)}
                    aria-label="Seleccionar todas"
                    disabled={rows.length === 0}
                    className="size-[18px] cursor-pointer accent-lime"
                  />
                </th>
                <th className="px-2 py-3 text-base font-medium text-white">
                  Nombre
                  {activeFolder && (
                    <span className="ml-3 inline-flex items-center gap-1.5 rounded-lg bg-raised px-2.5 py-1 align-middle text-xs font-normal text-zinc-200">
                      <Icon name="folder" className="size-3.5 text-limetext" /> {activeFolder.name}
                      <button type="button" onClick={() => setFolderId(null)} aria-label="Quitar el filtro de carpeta" className="text-muted hover:text-white">
                        <Icon name="x" className="size-3" />
                      </button>
                    </span>
                  )}
                </th>
                <th className="hidden px-2 py-3 font-medium sm:table-cell">Carpeta</th>
                <th className="px-2 py-3 text-right font-medium">Chats</th>
                <th className="w-14 py-3 pr-4">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const f = folderOf(t);
                const on = chosen.includes(t.id);
                return (
                  <tr key={t.id} className={`border-b border-line transition last:border-b-0 ${on ? "bg-raised" : "hover:bg-raised/50"}`}>
                    <td className="py-3 pl-6">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setPicked((p) => (on ? p.filter((x) => x !== t.id) : [...p, t.id]))}
                        aria-label={`Seleccionar ${t.name}`}
                        className="size-[18px] cursor-pointer accent-lime"
                      />
                    </td>
                    <td className="px-2 py-3">
                      <span className="flex items-center gap-2.5 font-medium">
                        <span className="size-2 shrink-0 rounded-full bg-lime" aria-hidden />
                        {t.name}
                      </span>
                    </td>
                    <td className="hidden px-2 py-3 sm:table-cell">
                      {f ? (
                        <button
                          type="button"
                          onClick={() => setFolderId(f.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-raised px-2.5 py-1 text-xs text-zinc-200 transition hover:text-white"
                        >
                          <Icon name="folder" className="size-3.5 text-muted" /> {f.name}
                        </button>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums text-muted">{t.count.toLocaleString("es")}</td>
                    <td className="py-3 pr-4 text-right">
                      <PopMenu label={`Opciones de ${t.name}`} items={rowMenu(t)} />
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <p className="font-medium">
                      {needle ? "Ninguna etiqueta coincide" : tags.length === 0 ? "Aún no tienes etiquetas" : "No hay etiquetas aquí"}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {needle
                        ? "Prueba con otra palabra."
                        : tags.length === 0
                          ? "Crea la primera con el botón Nueva etiqueta, o desde la ficha de cualquier chat."
                          : "Quita el filtro de carpeta o crea una etiqueta nueva."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* New tag */}
      <Dialog open={modal?.type === "newTag"} title="Nueva etiqueta" onClose={close}>
        <form onSubmit={(e) => submit(e, (d) => createTag(undefined, d))} className="flex flex-col gap-4">
          <Field label="Nombre" htmlFor="new-tag-name">
            <input id="new-tag-name" name="name" required maxLength={30} autoFocus placeholder="Ej: cliente VIP" className={field} />
          </Field>
          {folders.length > 0 && (
            <Field label="Carpeta" htmlFor="new-tag-folder">
              <Dropdown id="new-tag-folder" name="folder_id" label="Carpeta" defaultValue={folderId ?? ""} options={folderOptions} />
            </Field>
          )}
          <Actions busy={busy} label="Crear etiqueta" error={error} onCancel={close} />
        </form>
      </Dialog>

      {/* New folder */}
      <Dialog open={modal?.type === "newFolder"} title="Nueva carpeta" description="Agrupa etiquetas parecidas." onClose={close}>
        <form onSubmit={(e) => submit(e, (d) => createFolder(undefined, d))} className="flex flex-col gap-4">
          <Field label="Nombre" htmlFor="new-folder-name">
            <input id="new-folder-name" name="name" required maxLength={30} autoFocus placeholder="Ej: Ventas, Soporte" className={field} />
          </Field>
          <Actions busy={busy} label="Crear carpeta" error={error} onCancel={close} />
        </form>
      </Dialog>

      {/* Edit a tag: its name and its folder */}
      <Dialog open={modal?.type === "editTag"} title="Editar etiqueta" onClose={close}>
        {modal?.type === "editTag" && (
          <form
            onSubmit={(e) =>
              submit(e, async (d) => {
                const tag = modal.tag;
                const name = String(d.get("name") ?? "");
                const folder = String(d.get("folder_id") ?? "") || null;
                if (name.trim() !== tag.name) {
                  const res = await renameTag(tag.id, name);
                  if (res?.error) return res;
                }
                if ((tag.folder_id ?? null) !== folder) return moveTag(tag.id, folder);
              })
            }
            className="flex flex-col gap-4"
          >
            <Field label="Nombre" htmlFor="edit-tag-name">
              <input id="edit-tag-name" name="name" required maxLength={30} autoFocus defaultValue={modal.tag.name} className={field} />
            </Field>
            {folders.length > 0 && (
              <Field label="Carpeta" htmlFor="edit-tag-folder">
                <Dropdown id="edit-tag-folder" name="folder_id" label="Carpeta" defaultValue={modal.tag.folder_id ?? ""} options={folderOptions} />
              </Field>
            )}
            <Actions busy={busy} label="Guardar cambios" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

      {/* File one or several tags in a folder */}
      <Dialog
        open={modal?.type === "moveTags"}
        title="Agregar a una carpeta"
        description={modal?.type === "moveTags" ? modal.label : undefined}
        onClose={close}
      >
        {modal?.type === "moveTags" && (
          <form
            onSubmit={(e) =>
              submit(e, async (d) => {
                const folder = String(d.get("folder_id") ?? "") || null;
                const results = await Promise.all(modal.ids.map((id) => moveTag(id, folder)));
                const failed = results.find((r) => r?.error);
                if (failed) return failed;
                setPicked([]);
              })
            }
            className="flex flex-col gap-4"
          >
            <Field label="Carpeta" htmlFor="move-tag-folder">
              <Dropdown id="move-tag-folder" name="folder_id" label="Carpeta" defaultValue={modal.current ?? ""} options={folderOptions} />
            </Field>
            <Actions busy={busy} label="Guardar" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

      {/* Rename a folder */}
      <Dialog open={modal?.type === "renameFolder"} title="Renombrar carpeta" onClose={close}>
        {modal?.type === "renameFolder" && (
          <form onSubmit={(e) => submit(e, (d) => renameFolder(modal.folder.id, String(d.get("name") ?? "")))} className="flex flex-col gap-4">
            <Field label="Nombre" htmlFor="rename-folder-name">
              <input id="rename-folder-name" name="name" required maxLength={30} autoFocus defaultValue={modal.folder.name} className={field} />
            </Field>
            <Actions busy={busy} label="Guardar" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        pending={busy}
        title={confirm?.kind === "folder" ? "¿Eliminar esta carpeta?" : confirm && confirm.ids.length > 1 ? "¿Eliminar estas etiquetas?" : "¿Eliminar esta etiqueta?"}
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
              if (target.kind === "folder") {
                await deleteFolder(target.ids[0]);
                if (folderId === target.ids[0]) setFolderId(null);
              } else {
                await Promise.all(target.ids.map((id) => deleteTag(id)));
                setPicked((p) => p.filter((id) => !target.ids.includes(id)));
              }
            },
            () => setConfirm(null),
          );
        }}
      />
    </div>
  );
}

// The label is tied to its control by id, never wrapped around it: a <label> around the folder list forwards every
// click on an option to the list button, which reopens the list over the Save button.
function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

function Actions({ busy, label, error, onCancel }: { busy: boolean; label: string; error: string | null; onCancel: () => void }) {
  return (
    <>
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-red-400">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
      <div className="flex justify-end gap-2.5">
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancelar
        </button>
        <button disabled={busy} className={`${btnPrimary} min-w-36`}>
          {busy ? <Spinner /> : label}
        </button>
      </div>
    </>
  );
}
