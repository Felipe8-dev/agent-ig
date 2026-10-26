"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";
import { Spinner } from "./spinner";

// A confirmation before something that cannot be undone. Built on <dialog>, so focus stays inside it and Esc cancels.
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      onClick={(e) => {
        if (e.target === dialog.current && !pending) onCancel();
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-panel p-0 text-white shadow-2xl shadow-black/50 backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-950/60 text-red-400">
            <Icon name="trash" className="size-5" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 id="confirm-title" className="text-lg font-semibold">
              {title}
            </h2>
            <div className="text-sm leading-relaxed text-muted">{description}</div>
          </div>
        </div>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:border-zinc-600 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-[#fff] transition hover:bg-red-500 disabled:opacity-70"
          >
            {pending ? (
              <>
                <Spinner /> Eliminando…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
