"use client";

import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { deleteDocument, uploadDocument } from "../../actions";

type Doc = { id: string; filename: string; created_at: string };

const ACCEPT = ".pdf,.txt,.md,.csv";
// Keep in sync with MAX_UPLOAD_BYTES in actions.ts (the server action body limit).
const MAX_BYTES = 4 * 1024 * 1024 - 32 * 1024;

const ext = (name: string) => (name.split(".").pop() ?? "").toUpperCase();
const day = (iso: string) => new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });

// Documents are part of the bot's training: the same knowledge the "Sobre tu negocio" text feeds, in files.
export function DocumentsPanel({ botId, documents }: { botId: string; documents: Doc[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function upload(file: File | undefined) {
    if (!file || uploading) return;
    if (!/\.(pdf|txt|md|csv)$/i.test(file.name)) return setMessage({ ok: false, text: "Formatos soportados: PDF, TXT, MD y CSV." });
    if (file.size > MAX_BYTES) return setMessage({ ok: false, text: "El archivo supera 4 MB." });

    const data = new FormData();
    data.set("file", file);
    setMessage(null);
    setUploading(file.name);
    startTransition(async () => {
      try {
        const res = await uploadDocument(botId, undefined, data);
        setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: `“${file.name}” se agregó al entrenamiento.` });
      } catch {
        setMessage({ ok: false, text: "No se pudo subir el archivo. Intenta de nuevo." });
      } finally {
        setUploading(null);
        if (input.current) input.current.value = "";
      }
    });
  }

  function remove(doc: Doc) {
    setRemoving(doc.id);
    startTransition(async () => {
      try {
        await deleteDocument(botId, doc.id);
      } finally {
        setRemoving(null);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files[0]);
        }}
        className={`relative flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center transition ${
          dragging ? "border-limetext bg-lime/5" : "border-zinc-700 bg-panel hover:border-zinc-500"
        }`}
      >
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          onChange={(e) => upload(e.target.files?.[0])}
          disabled={Boolean(uploading)}
          aria-label="Subir documento"
          className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-progress"
        />
        <Icon name="upload" className={`size-6 ${dragging ? "text-limetext" : "text-muted"}`} />
        {uploading ? (
          <div className="flex w-full max-w-xs flex-col items-center gap-2" role="status">
            <p className="max-w-full truncate text-sm font-medium">Leyendo “{uploading}”…</p>
            <span className="h-1 w-full overflow-hidden rounded-full bg-raised">
              <span className="block h-full w-1/3 animate-[slide_1.1s_ease-in-out_infinite] rounded-full bg-lime" />
            </span>
            <p className="text-xs text-muted">Extrayendo el texto para que el bot pueda usarlo.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-sm">
              <span className="font-medium text-limetext">Elige un archivo</span>
              <span className="text-zinc-300"> o arrástralo aquí</span>
            </p>
            <p className="text-xs text-muted">Catálogos, preguntas frecuentes o políticas · PDF, TXT, MD o CSV · máx. 4 MB</p>
          </div>
        )}
      </div>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`flex items-start gap-2 text-sm ${message.ok ? "text-limetext" : "text-red-400"}`}
        >
          <Icon name={message.ok ? "check" : "alert"} className="mt-0.5 size-4" />
          {message.text}
        </p>
      )}

      {documents.length > 0 && (
        <ul className="flex flex-col">
          {documents.map((d) => (
            <li
              key={d.id}
              className={`flex items-center gap-3 border-b border-line/60 py-3 transition first:border-t ${
                removing === d.id ? "opacity-40" : ""
              }`}
            >
              <Icon name="file" className="size-5 text-muted" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{d.filename}</span>
                <span className="text-xs text-muted">
                  {ext(d.filename)} · agregado el {day(d.created_at)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => remove(d)}
                disabled={removing === d.id}
                aria-label={`Quitar ${d.filename}`}
                title="Quitar documento"
                className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-red-400 disabled:cursor-progress"
              >
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
