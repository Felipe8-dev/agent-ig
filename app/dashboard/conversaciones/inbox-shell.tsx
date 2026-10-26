"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition } from "react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { Spinner } from "@/components/spinner";

type Kind = "filter" | "chat";

const InboxContext = createContext<{ pending: boolean; kind: Kind; run: (fn: () => void, kind?: Kind) => void }>({
  pending: false,
  kind: "filter",
  run: (fn) => fn(),
});

export const useInbox = () => useContext(InboxContext);

// Holds the inbox's navigation state: a filter change dims the list, opening a chat shows the chat's skeleton.
export function InboxShell({ children, className }: { children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<Kind>("filter");
  return (
    <InboxContext.Provider
      value={{
        pending,
        kind,
        run: (fn, k = "filter") => {
          setKind(k);
          start(fn);
        },
      }}
    >
      <main className={className} aria-busy={pending}>
        {children}
      </main>
    </InboxContext.Provider>
  );
}

// The scrolling list. While a filter loads it dims and says so.
export function ListBusy({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending, kind } = useInbox();
  const busy = pending && kind === "filter";
  return (
    <div className={`relative ${className ?? ""}`}>
      {busy && (
        <div className="sticky top-4 z-10 flex h-0 justify-center" role="status">
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-raised px-3.5 text-xs text-white shadow-lg shadow-black/30">
            <Spinner className="size-3.5 text-limetext" /> Actualizando…
          </span>
        </div>
      )}
      <div className={`transition-opacity duration-150 ${busy ? "opacity-40" : ""}`}>{children}</div>
    </div>
  );
}

// A conversation in the list. Opening it covers the chat area with its skeleton at once.
export function ChatLink({
  href,
  className,
  selected,
  children,
}: {
  href: string;
  className?: string;
  selected?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { run } = useInbox();
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        run(() => router.push(href), "chat");
      }}
    >
      {children}
    </Link>
  );
}

// The chat area. While a conversation is opening, its skeleton sits over the old one.
export function ChatPane({ children }: { children: React.ReactNode }) {
  const { pending, kind } = useInbox();
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {children}
      {pending && kind === "chat" && (
        <div className="absolute inset-0 z-10 flex flex-col bg-ink">
          <DetailSkeleton />
        </div>
      )}
    </div>
  );
}
