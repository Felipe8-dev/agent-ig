"use client";

import { useId, useState } from "react";
import { Icon } from "./icons";

// A stacked, collapsible panel: the header always shows what it holds, a click opens everything inside.
// `rainbow` frames it in Instagram's gradient. Closed content stays mounted (and inert), so forms keep their state.
export function Widget({
  icon,
  title,
  summary,
  defaultOpen = false,
  rainbow = false,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  summary: string;
  defaultOpen?: boolean;
  rainbow?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  const panel = (
    <section className={`overflow-hidden bg-panel ${rainbow ? "rounded-[calc(1.5rem-1.5px)]" : "rounded-3xl"}`}>
      <h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={id}
          className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-raised/40 sm:px-6"
        >
          {icon}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xl font-semibold">{title}</span>
            <span className="truncate font-sans text-sm font-normal text-muted">{summary}</span>
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-muted">
            <Icon name="chevron" className={`size-4 transition duration-300 ${open ? "rotate-180 text-white" : ""}`} />
          </span>
        </button>
      </h2>

      <div
        id={id}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <div className="flex flex-col gap-5 px-5 pb-6 pt-2 sm:px-6">{children}</div>
        </div>
      </div>
    </section>
  );

  return rainbow ? <div className="ig-bg rounded-3xl p-[1.5px]">{panel}</div> : panel;
}
