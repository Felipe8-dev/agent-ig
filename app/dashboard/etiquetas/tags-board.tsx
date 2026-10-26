"use client";

import { useRef, useState, useTransition } from "react";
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

type View = "all" | "loose" | string;
type Modal =
  | { type: "newTag" }
  | { type: "newFolder" }
  | { type: "editTag"; tag: TagItem }
  | { type: "moveTag"; tag: TagItem }
  | { type: "renameFolder"; folder: TagFolder }
  | null;
type Pending = { kind: "tag" | "folder"; id: string; name: string; count: number } | null;

// The tags module: the folders on top (they filter the table), the buttons to make a tag or a folder beside them,
// a search box, and one table with every tag. Each row's menu edits it, files it in a folder or deletes it.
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
  const [modal, setModal] = useState<Modal>(null);
  const [confirm, setConfirm] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const known = new Set(folders.map((f) => f.id));
  const folderOf = (t: TagItem) => folders.find((f) => f.id === t.folder_id);
  const looseCount = tags.filter((t) => !t.folder_id || !known.has(t.folder_id)).length;
  const inView = tags.filter((t) =>
    view === "all" ? true : view === "loose" ? !t.folder_id || !known.has(t.folder_id) : t.folder_id === view,
  );
  const needle = term.trim().toLowerCase();
  const rows = inView.filter((t) => !needle || t.name.toLowerCase().includes(needle));
  const folderOptions = [{ value: "", label: "Sin carpeta" }, ...folders.map((f) => ({ value: f.id, label: f.name }))];

  function run(action: () => Promise<ActionState | void>, done?: () => void) {
    setError(null);
    start(async () => {
      const res = await action();
      if (res && res.error) return setError(res.error);
      done?.();
    });
  }

  function rowMenu(t: TagItem): MenuItem[] {
    return [
      { label: "Editar", icon: "edit", onSelect: () => setModal({ type: "editTag", tag: t }) },
      ...(folders.length > 0
        ? [
            {
              label: folderOf(t) ? "Cambiar de carpeta" : "Agregar a una carpeta",
              icon: "folder" as const,
              onSelect: () => setModal({ type: "moveTag", tag: t }),
            },
          ]
        : []),
      {
        label: "Eliminar",
        icon: "trash",
        danger: true,
        onSelect: () => setConfirm({ kind: "tag", id: t.id, name: t.name, count: t.count }),
      },
    ];
  }

  const close = () => setModal(null);
  const submit = (e: React.FormEvent<HTMLFormElement>, action: (data: FormData) => Promise<ActionState | void>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(() => action(data), close);
  };

  const chip = (key: View, label: string, count: number, icon?: "folder") => {
    const active = view === key;
    const folder = folders.find((f) => f.id === key);
    return (
      <li key={key} className="flex items-center">
        <span
          className={`inline-flex items-center rounded-xl transition ${
            active ? "bg-lime text-onlime" : "bg-raised text-zinc-200 hover:text-white"
          }`}
        >
          <button
            type="button"
            onClick={() => setView(key)}
            aria-pressed={active}
            className="inline-flex h-9 items-center gap-2 px-3.5 text-sm font-medium"
          >
            {icon && <Icon name={icon} className="size-4" />}
            {label}
            <span className={`text-xs tabular-nums ${active ? "opacity-70" : "text-muted"}`}>{count}</span>
          </button>
          {folder && active && (
            <PopMenu
              label={`Opciones de la carpeta ${folder.name}`}
              className="mr-1 size-7 !text-onlime hover:!bg-black/10"
              items={[
                { label: "Renombrar", icon: "edit", onSelect: () => setModal({ type: "renameFolder", folder }) },
                {
                  label: "Eliminar carpeta",
                  icon: "trash",
                  danger: true,
                  onSelect: () => setConfirm({ kind: "folder", id: folder.id, name: folder.name, count: count }),
                },
              ]}
            />
          )}
        </span>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap items-center gap-2" aria-label="Carpetas">
          {chip("all", "Todas", tags.length)}
          {folders.length > 0 && chip("loose", "Sin carpeta", looseCount)}
          {folders.map((f) => chip(f.id, f.name, tags.filter((t) => t.folder_id === f.id).length, "folder"))}
        </ul>

        <div className="flex gap-2">
          <button type="button" onClick={() => setModal({ type: "newFolder" })} className={btnSecondary}>
            <Icon name="folder" className="size-4" /> Crear carpeta
          </button>
          <button type="button" onClick={() => setModal({ type: "newTag" })} className={btnPrimary}>
            <Icon name="plus" className="size-4" /> Crear etiqueta
          </button>
        </div>
      </div>

      {!foldersReady && (
        <p className="flex items-start gap-2 rounded-xl bg-panel p-3 text-sm text-muted">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          Para usar carpetas falta aplicar la migración 0005 en Supabase. Mientras tanto las etiquetas funcionan sueltas.
        </p>
      )}
      {error && !modal && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-950/40 px-4 py-3 text-sm text-red-300">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      <label className="relative block">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar etiqueta"
          aria-label="Buscar etiqueta"
          className={`${field} pl-10`}
        />
      </label>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-xs text-zinc-300">
            <tr className="border-b border-line bg-raised">
              <th className="px-4 py-3 font-medium">Etiqueta</th>
              <th className="px-4 py-3 font-medium">Carpeta</th>
              <th className="px-4 py-3 text-right font-medium">Chats</th>
              <th className="w-14 px-3 py-3">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const f = folderOf(t);
              return (
                <tr key={t.id} className="border-b border-line transition last:border-b-0 hover:bg-raised/50">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2.5 font-medium">
                      <span className="size-2 shrink-0 rounded-full bg-lime" aria-hidden />
                      {t.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {f ? (
                      <button
                        type="button"
                        onClick={() => setView(f.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-raised px-2.5 py-1 text-xs text-zinc-200 transition hover:text-white"
                      >
                        <Icon name="folder" className="size-3.5 text-muted" /> {f.name}
                      </button>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{t.count.toLocaleString("es")}</td>
                  <td className="px-3 py-3 text-right">
                    <PopMenu label={`Opciones de ${t.name}`} items={rowMenu(t)} />
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center">
                  <p className="font-medium">
                    {needle ? "Ninguna etiqueta coincide" : tags.length === 0 ? "Aún no tienes etiquetas" : "No hay etiquetas aquí"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {needle
                      ? "Prueba con otra palabra."
                      : tags.length === 0
                        ? "Crea la primera con el botón Crear etiqueta, o desde la ficha de cualquier chat."
                        : "Elige otra carpeta o crea una etiqueta nueva."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* New tag */}
      <Dialog open={modal?.type === "newTag"} title="Crear etiqueta" onClose={close}>
        <form ref={form} onSubmit={(e) => submit(e, (d) => createTag(undefined, d))} className="flex flex-col gap-4">
          <Field label="Nombre">
            <input name="name" required maxLength={30} autoFocus placeholder="Ej: cliente VIP" className={field} />
          </Field>
          {folders.length > 0 && (
            <Field label="Carpeta">
              <Dropdown name="folder_id" label="Carpeta" defaultValue={folders.some((f) => f.id === view) ? view : ""} options={folderOptions} />
            </Field>
          )}
          <Actions busy={busy} label="Crear etiqueta" error={error} onCancel={close} />
        </form>
      </Dialog>

      {/* New folder */}
      <Dialog open={modal?.type === "newFolder"} title="Crear carpeta" description="Agrupa etiquetas parecidas." onClose={close}>
        <form onSubmit={(e) => submit(e, (d) => createFolder(undefined, d))} className="flex flex-col gap-4">
          <Field label="Nombre">
            <input name="name" required maxLength={30} autoFocus placeholder="Ej: Ventas, Soporte" className={field} />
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
            <Field label="Nombre">
              <input name="name" required maxLength={30} autoFocus defaultValue={modal.tag.name} className={field} />
            </Field>
            {folders.length > 0 && (
              <Field label="Carpeta">
                <Dropdown name="folder_id" label="Carpeta" defaultValue={modal.tag.folder_id ?? ""} options={folderOptions} />
              </Field>
            )}
            <Actions busy={busy} label="Guardar cambios" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

      {/* File a tag in a folder */}
      <Dialog
        open={modal?.type === "moveTag"}
        title={modal?.type === "moveTag" && folderOf(modal.tag) ? "Cambiar de carpeta" : "Agregar a una carpeta"}
        description={modal?.type === "moveTag" ? `Etiqueta: ${modal.tag.name}` : undefined}
        onClose={close}
      >
        {modal?.type === "moveTag" && (
          <form
            onSubmit={(e) => submit(e, (d) => moveTag(modal.tag.id, String(d.get("folder_id") ?? "") || null))}
            className="flex flex-col gap-4"
          >
            <Field label="Carpeta">
              <Dropdown name="folder_id" label="Carpeta" defaultValue={modal.tag.folder_id ?? ""} options={folderOptions} />
            </Field>
            <Actions busy={busy} label="Guardar" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

      {/* Rename a folder */}
      <Dialog open={modal?.type === "renameFolder"} title="Renombrar carpeta" onClose={close}>
        {modal?.type === "renameFolder" && (
          <form onSubmit={(e) => submit(e, (d) => renameFolder(modal.folder.id, String(d.get("name") ?? "")))} className="flex flex-col gap-4">
            <Field label="Nombre">
              <input name="name" required maxLength={30} autoFocus defaultValue={modal.folder.name} className={field} />
            </Field>
            <Actions busy={busy} label="Guardar" error={error} onCancel={close} />
          </form>
        )}
      </Dialog>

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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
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
