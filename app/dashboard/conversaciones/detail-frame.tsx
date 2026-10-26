"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";

// The chat's frame: a slim header with only the person's photo and name, and an ID-card button that opens the
// customer's profile. Below the wide breakpoint the profile slides over the chat instead of squeezing it.
export function DetailFrame({
  backHref,
  header,
  profile,
  children,
}: {
  backHref: string;
  header: React.ReactNode;
  profile: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link
          href={backHref}
          className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white lg:hidden"
          aria-label="Volver a la lista"
        >
          <Icon name="arrowLeft" className="size-[18px]" />
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-3">{header}</div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-pressed={open}
          aria-controls="ficha"
          aria-label={open ? "Cerrar la ficha del cliente" : "Ver la ficha del cliente"}
          title="Ficha del cliente"
          className={`grid size-10 shrink-0 place-items-center rounded-xl transition ${
            open ? "bg-raised text-limetext" : "text-muted hover:bg-raised hover:text-white"
          }`}
        >
          <Icon name="idcard" className="size-[22px]" />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>

        {open && (
          <>
            <button
              type="button"
              aria-label="Cerrar la ficha"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-20 bg-black/50 xl:hidden"
            />
            <aside
              id="ficha"
              className="fixed inset-y-0 right-0 z-30 w-[22rem] max-w-full overflow-y-auto overscroll-contain border-l border-line bg-panel p-5 shadow-2xl shadow-black/40 xl:static xl:z-auto xl:w-80 xl:shrink-0 xl:bg-transparent xl:shadow-none"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar la ficha"
                className="mb-2 ml-auto grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white xl:hidden"
              >
                <Icon name="x" className="size-4" />
              </button>
              {profile}
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
