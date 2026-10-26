"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";
import { field } from "./ui";

export type DropdownOption = { value: string; label: string; hint?: string; leading?: React.ReactNode };

// A listbox that matches the rest of the form: the chosen option on the button, a panel of options under it,
// full keyboard control, and a hidden input so it posts with the form like a native select.
export function Dropdown({
  id,
  name,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Elegir",
  label,
  invalid = false,
}: {
  id?: string;
  name: string;
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  invalid?: boolean;
}) {
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? internal;
  const selected = options.find((o) => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function choose(next: string) {
    setInternal(next);
    onChange?.(next);
    setOpen(false);
  }

  function openList() {
    setActive(Math.max(0, options.findIndex((o) => o.value === current)));
    setOpen(true);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(options[active].value);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative">
      <input type="hidden" name={name} value={current} />
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${field} flex items-center gap-3 pr-4 text-left ${
          invalid ? "border-red-500/70 hover:border-red-500 focus:border-red-500 focus:ring-red-500/15" : open ? "border-limetext ring-4 ring-limetext/15" : ""
        }`}
      >
        {selected?.leading}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`truncate ${selected ? "" : "text-zinc-500"}`}>{selected?.label ?? placeholder}</span>
          {selected?.hint && <span className="truncate text-xs text-muted">{selected.hint}</span>}
        </span>
        <Icon name="chevron" className={`size-4 shrink-0 text-muted transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-2 flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-xl border border-line bg-panel p-1.5 shadow-2xl shadow-black/40"
        >
          {options.map((o, i) => {
            const isSelected = o.value === current;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={isSelected}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(o.value)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  i === active ? "bg-raised" : ""
                } ${isSelected ? "text-white" : "text-zinc-300"}`}
              >
                {o.leading}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{o.label}</span>
                  {o.hint && <span className="truncate text-xs text-muted">{o.hint}</span>}
                </span>
                {isSelected && <Icon name="check" className="size-4 shrink-0 text-limetext" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
