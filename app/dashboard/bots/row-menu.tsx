"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { deleteBot } from "../actions";

// The three dots at the end of a bot row: edit it or delete it. The menu is fixed-positioned from the button,
// so the table's horizontal scroll never clips it.
export function RowMenu({ botId, name }: { botId: string; name: string }) {
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const [deleting, startDelete] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const open = at !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setAt(null);
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    if (open) return setAt(null);
    const r = e.currentTarget.getBoundingClientRect();
    setAt({ top: r.bottom + 4, right: window.innerWidth - r.right });
  }

  function remove() {
    startDelete(async () => {
      await deleteBot(botId);
    });
  }

  return (
    <div ref={root} className="inline-block">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Acciones de ${name}`}
        className={`grid size-8 place-items-center rounded-lg transition hover:bg-raised hover:text-white ${
          open ? "bg-raised text-white" : "text-muted"
        }`}
      >
        {deleting ? <Spinner className="size-4" /> : <Icon name="dots" className="size-[18px]" />}
      </button>

      {at && (
        <div
          role="menu"
          style={{ top: at.top, right: at.right }}
          className="fixed z-40 flex w-44 flex-col rounded-xl border border-line bg-panel p-1.5 shadow-2xl shadow-black/40"
        >
          <Link
            role="menuitem"
            href={`/dashboard/bot/${botId}`}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-zinc-200 transition hover:bg-raised hover:text-white"
          >
            <Icon name="edit" className="size-4 text-muted" /> Editar bot
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAt(null);
              setConfirming(true);
            }}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-red-400 transition hover:bg-red-950/40"
          >
            <Icon name="trash" className="size-4" /> Eliminar bot
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        pending={deleting}
        title="¿Eliminar este bot?"
        description={
          <>
            Se borrarán <strong className="font-medium text-white">{name}</strong>, sus documentos y todas sus
            conversaciones. Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Sí, eliminar bot"
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
