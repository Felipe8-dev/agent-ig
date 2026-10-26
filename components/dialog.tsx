"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";

// A window over the page. Built on <dialog>, so focus stays inside it and Esc closes it. By default it has a title and
// a close button; with `bare` the content brings its own header and fills the whole window.
export function Dialog({
  open,
  title,
  description,
  onClose,
  wide = false,
  bare = false,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  /** A larger window, for a sheet with several sections. */
  wide?: boolean;
  /** No title row and no padding: the content draws everything itself. */
  bare?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={bare ? title || "Ventana" : undefined}
      aria-labelledby={bare ? undefined : "dialog-title"}
      className={`m-auto max-h-[calc(100vh-2rem)] ${
        wide ? "w-[min(52rem,calc(100vw-2rem))]" : "w-[min(26rem,calc(100vw-2rem))]"
      } rounded-2xl border border-line bg-panel p-0 text-white shadow-2xl shadow-black/50 backdrop:bg-black/60 backdrop:backdrop-blur-[2px]`}
    >
      {open &&
        (bare ? (
          children
        ) : (
          <div className="flex flex-col gap-5 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="dialog-title" className="text-lg font-semibold">
                  {title}
                </h2>
                {description && <p className="text-sm text-muted">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
              >
                <Icon name="x" className="size-4" />
              </button>
            </div>
            {children}
          </div>
        ))}
    </dialog>
  );
}
