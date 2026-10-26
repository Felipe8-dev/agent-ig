"use client";

import { createContext, useContext, useTransition } from "react";
import { Spinner } from "@/components/spinner";

const InboxContext = createContext<{ pending: boolean; run: (fn: () => void) => void }>({
  pending: false,
  run: (fn) => fn(),
});

export const useInbox = () => useContext(InboxContext);

// Holds the inbox's navigation state, so the filter bar can start a transition and the list can show it is busy.
export function InboxShell({ children, className }: { children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <InboxContext.Provider value={{ pending, run: (fn) => start(fn) }}>
      <main className={className} aria-busy={pending}>
        {children}
      </main>
    </InboxContext.Provider>
  );
}

// The scrolling list. While a filter loads it dims and says so.
export function ListBusy({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useInbox();
  return (
    <div className={`relative ${className ?? ""}`}>
      {pending && (
        <div className="sticky top-4 z-10 flex h-0 justify-center" role="status">
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-raised px-3.5 text-xs text-white shadow-lg shadow-black/30">
            <Spinner className="size-3.5 text-limetext" /> Actualizando…
          </span>
        </div>
      )}
      <div className={`transition-opacity duration-150 ${pending ? "opacity-40" : ""}`}>{children}</div>
    </div>
  );
}
