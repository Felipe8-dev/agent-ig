"use client";

import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { readDocumentText } from "../../actions";

// A document picked while the bot does not exist yet: it is read now (so a bad file shows up at once and the phone can
// already answer from it) and kept here until the bot is created, when it is saved with it.
export type PendingDoc = { id: string; file: File; text: string };

const ACCEPT = ".pdf,.txt,.md,.csv";
const FORMATS = ["PDF", "TXT", "MD", "CSV"];
const MAX_BYTES = 4 * 1024 * 1024 - 32 * 1024;
const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export function PendingDocuments({ docs, onChange }: { docs: PendingDoc[]; onChange: (docs: PendingDoc[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  function add(file: File | undefined) {
    if (!file || reading) return;
    if (!/\.(pdf|txt|md|csv)$/i.test(file.name)) return setError("Formatos soportados: PDF, TXT, MD y CSV.");
    if (file.size > MAX_BYTES) return setError("El archivo supera 4 MB.");
    const data = new FormData();
    data.set("file", file);
    setError(null);
    setReading(file.name);
    start(async () => {
      try {
        const res = await readDocumentText(data);
        if (res.error || !res.text) setError(res.error ?? "No se pudo leer el archivo.");
        else onChange([...docs, { id: crypto.randomUUID(), file, text: res.text }]);
      } catch {
        setError("No se pudo leer el archivo. Intenta de nuevo.");
      } finally {
        setReading(null);
        if (input.current) input.current.value = "";
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files[0]);
        }}
        className={`group relative flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging ? "border-limetext bg-lime/10" : "border-zinc-700 bg-panel hover:border-limetext/70 hover:bg-raised/60"
        }`}
      >
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          onChange={(e) => add(e.target.files?.[0])}
          disabled={Boolean(reading)}
          aria-label="Subir documento"
          className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-progress"
        />
        <span className={`grid size-12 place-items-center rounded-2xl ${dragging ? "bg-lime text-onlime" : "bg-raised text-limetext"}`}>
          {reading ? <Spinner className="size-5" /> : <Icon name="upload" className="size-5" />}
        </span>
        {reading ? (
          <p className="max-w-full truncate text-sm font-medium" role="status">
            Leyendo “{reading}”…
          </p>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-[15px]">
              <span className="font-semibold text-limetext">Elige un archivo</span>
              <span className="text-zinc-300"> o arrástralo hasta aquí</span>
            </p>
            <p className="text-xs text-muted">Catálogos, listas de precios o políticas · máximo 4 MB cada uno</p>
            <ul className="mt-1 flex gap-1.5" aria-label="Formatos admitidos">
              {FORMATS.map((f) => (
                <li key={f} className="rounded-md bg-raised px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-sm text-red-400">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {docs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3.5 rounded-xl bg-panel px-4 py-3 ring-1 ring-line">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-raised text-[10px] font-bold tracking-wide text-limetext">
                {(d.file.name.split(".").pop() ?? "").toUpperCase().slice(0, 4)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{d.file.name}</span>
                <span className="text-xs text-muted">{size(d.file.size)} · se guarda al crear el bot</span>
              </span>
              <button
                type="button"
                onClick={() => onChange(docs.filter((x) => x.id !== d.id))}
                aria-label={`Quitar ${d.file.name}`}
                title="Quitar documento"
                className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-red-400"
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
