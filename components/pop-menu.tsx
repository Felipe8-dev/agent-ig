"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";

export type MenuItem = { label: string; icon?: IconName; danger?: boolean; onSelect: () => void };

// A "⋯" button with a small menu. Fixed-positioned from the button, so a scrolling or clipped parent never cuts it.
export function PopMenu({ label, items, className = "size-8" }: { label: string; items: MenuItem[]; className?: string }) {
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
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

  return (
    <div ref={root} className="inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={(e) => {
          if (open) return setAt(null);
          const r = e.currentTarget.getBoundingClientRect();
          setAt({ top: r.bottom + 4, right: window.innerWidth - r.right });
        }}
        className={`grid place-items-center rounded-lg transition hover:bg-raised hover:text-white ${className} ${
          open ? "bg-raised text-white" : "text-muted"
        }`}
      >
        <Icon name="dots" className="size-[18px]" />
      </button>
      {at && (
        <div
          role="menu"
          style={{ top: at.top, right: at.right }}
          className="fixed z-40 flex max-h-72 w-52 flex-col gap-0.5 overflow-y-auto rounded-xl border border-line bg-panel p-1.5 shadow-2xl shadow-black/40"
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setAt(null);
                it.onSelect();
              }}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                it.danger ? "text-red-400 hover:bg-red-950/40" : "text-zinc-200 hover:bg-raised hover:text-white"
              }`}
            >
              {it.icon && <Icon name={it.icon} className={`size-4 shrink-0 ${it.danger ? "" : "text-muted"}`} />}
              <span className="truncate">{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
