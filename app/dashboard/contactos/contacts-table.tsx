"use client";

import { useState, useTransition } from "react";
import { DataTable, EmptyRows, type Column } from "@/components/data-table";
import { Dialog } from "@/components/dialog";
import { Dropdown } from "@/components/dropdown";
import { ContactsIllustration, Icon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { Avatar, btnPrimary, btnSecondary } from "@/components/ui";
import type { TagFolder, TagItem } from "@/lib/tags";
import { applyTag } from "../actions";
import { ContactDialog, useContactSheet } from "./contact-dialog";

export type ContactRow = {
  id: string;
  name: string;
  username: string | null;
  pic: string | null;
  verified: boolean;
  followers: number | null;
  tags: { id: string; name: string }[];
  status: "waiting" | "paused" | "answered";
  lastLabel: string;
};

const STATUS = {
  waiting: { label: "Sin responder", cls: "bg-lime/15 font-medium text-limetext" },
  paused: { label: "En pausa", cls: "bg-raised text-zinc-200" },
  answered: { label: "Atendido", cls: "text-muted" },
} as const;

// The contacts table: avatar, name, tags, state and last message, with a tick box on every row. Choosing a contact
// opens its sheet in a window; ticking several lets one tag be added to all of them.
export function ContactsTable({
  rows,
  tags,
  folders,
  search,
  demo,
}: {
  rows: ContactRow[];
  tags: TagItem[];
  folders: TagFolder[];
  /** Whether the list is filtered by a search (changes the empty message). */
  search: boolean;
  /** Trial accounts receive no real DMs, so the empty message says so. */
  demo: boolean;
}) {
  const sheet = useContactSheet();
  const [picked, setPicked] = useState<string[]>([]);
  const [tagging, setTagging] = useState(false);
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const ids = rows.map((r) => r.id);
  const chosen = picked.filter((id) => ids.includes(id));
  const allChosen = rows.length > 0 && chosen.length === rows.length;

  const columns: Column<ContactRow>[] = [
    {
      key: "avatar",
      header: "Avatar",
      cell: (c) => (
        <button type="button" onClick={() => sheet.open(c.id)} aria-label={`Abrir la ficha de ${c.name}`} className="block rounded-full">
          <Avatar src={c.pic} name={c.name} size="size-12" />
        </button>
      ),
      className: "w-24",
    },
    {
      key: "name",
      header: "Nombre",
      cell: (c) => (
        <button type="button" onClick={() => sheet.open(c.id)} className="flex min-w-0 flex-col text-left hover:text-limetext">
          <span className="flex items-center gap-1.5 truncate font-medium">
            {c.name}
            {c.verified && <Icon name="verified" className="size-4 shrink-0 text-sky-400" />}
          </span>
          <span className="truncate text-xs text-muted">{c.username ? `@${c.username}` : "Usuario de Instagram"}</span>
        </button>
      ),
    },
    {
      key: "tags",
      header: "Etiquetas",
      from: "md",
      cell: (c) =>
        c.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1.5">
            {c.tags.slice(0, 2).map((t) => (
              <span key={t.id} className="inline-flex rounded-lg bg-lime/15 px-2 py-0.5 text-xs font-medium text-limetext">
                {t.name}
              </span>
            ))}
            {c.tags.length > 2 && <span className="text-xs text-muted">+{c.tags.length - 2}</span>}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: "status",
      header: "Estado",
      cell: (c) => (
        <span className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
      ),
    },
    {
      key: "followers",
      header: "Seguidores",
      from: "lg",
      align: "right",
      cell: (c) =>
        c.followers != null ? <span className="tabular-nums">{c.followers.toLocaleString("es")}</span> : <span className="text-muted">—</span>,
    },
    { key: "last", header: "Último mensaje", cell: (c) => <span className="whitespace-nowrap text-muted">{c.lastLabel}</span> },
  ];

  function addTagToChosen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const tagId = String(new FormData(e.currentTarget).get("tag") ?? "");
    if (!tagId) return setError("Elige una etiqueta.");
    setError(null);
    start(async () => {
      await Promise.all(chosen.map((id) => applyTag(id, tagId)));
      setTagging(false);
      setPicked([]);
    });
  }

  const folderName = (t: TagItem) => folders.find((f) => f.id === t.folder_id)?.name;

  return (
    <>
      {chosen.length > 0 && (
        <div className="mx-6 mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-raised px-4 py-2.5 text-sm">
          <span className="font-medium">
            {chosen.length} {chosen.length === 1 ? "seleccionado" : "seleccionados"}
          </span>
          {tags.length > 0 && (
            <button type="button" onClick={() => setTagging(true)} className="inline-flex items-center gap-1.5 text-muted transition hover:text-white">
              <Icon name="tag" className="size-4" /> Agregar una etiqueta
            </button>
          )}
          <button type="button" onClick={() => setPicked([])} className="ml-auto text-muted transition hover:text-white">
            Quitar selección
          </button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(c) => c.id}
        rowLabel={(c) => c.name}
        minWidth={680}
        selection={{
          selected: chosen,
          onToggle: (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
          onToggleAll: () => setPicked(allChosen ? [] : ids),
        }}
        empty={
          <EmptyRows
            title={search ? "Ningún contacto coincide" : "Aún no tienes contactos"}
            hint={
              search
                ? "Prueba con otro nombre o @usuario."
                : demo
                  ? "Con tu cuenta definitiva, cada persona que le escriba a tu Instagram aparecerá aquí."
                  : "Cuando alguien escriba a tu cuenta de Instagram aparecerá aquí."
            }
            illustration={search ? undefined : <ContactsIllustration />}
          />
        }
      />

      <ContactDialog id={sheet.id} card={sheet.card} error={sheet.error} onClose={sheet.close} onReload={sheet.reload} />

      <Dialog
        open={tagging}
        title="Agregar una etiqueta"
        description={`Se pondrá en ${chosen.length} ${chosen.length === 1 ? "contacto" : "contactos"}.`}
        onClose={() => setTagging(false)}
      >
        <form onSubmit={addTagToChosen} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="bulk-tag" className="text-sm font-medium">
              Etiqueta
            </label>
            <Dropdown
              id="bulk-tag"
              name="tag"
              label="Etiqueta"
              placeholder="Elige una etiqueta"
              defaultValue=""
              options={tags.map((t) => ({ value: t.id, label: t.name, hint: folderName(t) }))}
            />
          </div>
          {error && (
            <p role="alert" className="flex items-start gap-1.5 text-sm text-red-400">
              <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setTagging(false)} className={btnSecondary}>
              Cancelar
            </button>
            <button disabled={busy} className={`${btnPrimary} min-w-36`}>
              {busy ? <Spinner /> : "Agregar"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
