"use client";

import { useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dropdown } from "@/components/dropdown";
import { Icon } from "@/components/icons";
import { PopMenu, type MenuItem } from "@/components/pop-menu";
import { Spinner } from "@/components/spinner";
import { field } from "@/components/ui";
import type { TagFolder, TagItem } from "@/lib/tags";
import { createFolder, createTag, deleteFolder, deleteTag, moveTag, renameFolder, renameTag, type ActionState } from "../actions";

type Editing = { kind: "tag" | "folder"; id: string } | null;
type Pending = { kind: "tag" | "folder"; id: string; name: string; count: number } | null;

// Where tags are made and kept in order: loose, or filed in folders. The same tags are the ones offered on every
// customer's sheet, so a tag made here can go on as many chats as wanted.
export function TagsManager({
  tags,
  folders,
  foldersReady,
}: {
  tags: TagItem[];
  folders: TagFolder[];
  foldersReady: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [editing, setEditing] = useState<Editing>(null);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState<Pending>(null);
  const tagForm = useRef<HTMLFormElement>(null);
  const folderForm = useRef<HTMLFormElement>(null);

  // Runs a server action and shows its error, if any.
  function run(action: () => Promise<ActionState | void>, after?: () => void) {
    setError(null);
    start(async () => {
      const res = await action();
      if (res && res.error) return setError(res.error);
      after?.();
    });
  }

  const loose = tags.filter((t) => !t.folder_id || !folders.some((f) => f.id === t.folder_id));
  const folderOptions = [{ value: "", label: "Sin carpeta" }, ...folders.map((f) => ({ value: f.id, label: f.name }))];

  function commitRename() {
    if (!editing) return;
    const { kind, id } = editing;
    run(() => (kind === "tag" ? renameTag(id, draft) : renameFolder(id, draft)), () => setEditing(null));
  }

  function tagItems(t: TagItem): MenuItem[] {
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
        .map((f) => ({
          label: `Mover a ${f.name}`,
          icon: "folder" as const,
          onSelect: () => run(() => moveTag(t.id, f.id)),
        })),
      ...(t.folder_id
        ? [{ label: "Sacar de la carpeta", icon: "x" as const, onSelect: () => run(() => moveTag(t.id, null)) }]
        : []),
      {
        label: "Eliminar",
        icon: "trash",
        danger: true,
        onSelect: () => setConfirm({ kind: "tag", id: t.id, name: t.name, count: t.count }),
      },
    ];
  }

  function chip(t: TagItem) {
    if (editing?.kind === "tag" && editing.id === t.id) {
      return (
        <RenameInput
          value={draft}
          onChange={setDraft}
          onSubmit={commitRename}
          onCancel={() => setEditing(null)}
          label="Nuevo nombre de la etiqueta"
        />
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-xl bg-raised py-1 pl-3 pr-1 text-sm">
        <span className="size-1.5 rounded-full bg-lime" aria-hidden />
        <span className="ml-1 font-medium">{t.name}</span>
        <span className="ml-1 text-xs tabular-nums text-muted" title={`En ${t.count} ${t.count === 1 ? "chat" : "chats"}`}>
          {t.count}
        </span>
        <PopMenu label={`Opciones de ${t.name}`} items={tagItems(t)} className="size-7" />
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          ref={tagForm}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            run(() => createTag(undefined, data), () => tagForm.current?.reset());
          }}
          className="flex flex-col gap-2.5 rounded-2xl bg-raised p-4"
        >
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon name="tag" className="size-4 text-limetext" /> Nueva etiqueta
          </p>
          <input name="name" required maxLength={30} placeholder="Ej: cliente VIP" aria-label="Nombre de la etiqueta" className={`${field} py-2`} />
          {foldersReady && folders.length > 0 && (
            <Dropdown name="folder_id" label="Carpeta" defaultValue="" options={folderOptions} />
          )}
          <button
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-lime px-4 py-2 text-sm font-semibold text-onlime transition hover:bg-lime-dim disabled:opacity-60"
          >
            {busy ? <Spinner /> : <Icon name="plus" className="size-4" />} Crear etiqueta
          </button>
        </form>

        <form
          ref={folderForm}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            run(() => createFolder(undefined, data), () => folderForm.current?.reset());
          }}
          className="flex flex-col gap-2.5 rounded-2xl bg-raised p-4"
        >
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon name="folder" className="size-4 text-limetext" /> Nueva carpeta
          </p>
          <input name="name" required maxLength={30} placeholder="Ej: Ventas, Soporte" aria-label="Nombre de la carpeta" className={`${field} py-2`} />
          <p className="text-xs text-muted">
            Agrupa etiquetas parecidas. Si no quieres carpetas, deja las etiquetas sueltas.
          </p>
          <button
            disabled={busy}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-line transition hover:bg-panel disabled:opacity-60"
          >
            {busy ? <Spinner /> : <Icon name="folder" className="size-4" />} Crear carpeta
          </button>
        </form>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-400">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {tags.length === 0 && folders.length === 0 ? (
        <p className="text-sm text-muted">
          Aún no tienes etiquetas. Crea una aquí o directamente desde la ficha de una conversación.
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {folders.map((f) => {
            const inside = tags.filter((t) => t.folder_id === f.id);
            const isEditing = editing?.kind === "folder" && editing.id === f.id;
            return (
              <section key={f.id} className="flex flex-col gap-3 rounded-2xl bg-raised/50 p-4 ring-1 ring-line">
                <div className="flex items-center gap-2.5">
                  <Icon name="folder" className="size-5 shrink-0 text-limetext" />
                  {isEditing ? (
                    <RenameInput
                      value={draft}
                      onChange={setDraft}
                      onSubmit={commitRename}
                      onCancel={() => setEditing(null)}
                      label="Nuevo nombre de la carpeta"
                    />
                  ) : (
                    <h3 className="min-w-0 flex-1 truncate font-semibold">
                      {f.name} <span className="ml-1 text-sm font-normal text-muted">{inside.length}</span>
                    </h3>
                  )}
                  <PopMenu
                    label={`Opciones de la carpeta ${f.name}`}
                    items={[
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
                        onSelect: () => setConfirm({ kind: "folder", id: f.id, name: f.name, count: inside.length }),
                      },
                    ]}
                  />
                </div>
                {inside.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {inside.map((t) => (
                      <li key={t.id}>{chip(t)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Carpeta vacía. Mueve etiquetas aquí desde su menú.</p>
                )}
              </section>
            );
          })}

          {loose.length > 0 && (
            <section className="flex flex-col gap-3">
              {folders.length > 0 && <h3 className="text-sm font-semibold text-muted">Sin carpeta</h3>}
              <ul className="flex flex-wrap gap-2">
                {loose.map((t) => (
                  <li key={t.id}>{chip(t)}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {!foldersReady && (
        <p className="flex items-start gap-2 rounded-xl bg-raised p-3 text-sm text-muted">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          Para usar carpetas falta aplicar la migración 0005 en Supabase. Mientras tanto las etiquetas funcionan sueltas.
        </p>
      )}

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
              else await deleteFolder(target.id);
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
    <span className="inline-flex min-w-0 flex-1 items-center gap-1.5">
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
      <button
        type="button"
        onClick={onSubmit}
        aria-label="Guardar nombre"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-lime text-onlime transition hover:bg-lime-dim"
      >
        <Icon name="check" className="size-4" />
      </button>
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancelar"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-panel hover:text-white"
      >
        <Icon name="x" className="size-4" />
      </button>
    </span>
  );
}
