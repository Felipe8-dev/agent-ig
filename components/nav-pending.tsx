"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { skeletonFor } from "./page-skeletons";

// Which page a clicked link is heading to, while it loads. A small external store, because the link
// (in the menu, a list, a button) and the page area live in different parts of the tree.
let target: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
function setTarget(next: string | null) {
  if (target === next) return;
  target = next;
  listeners.forEach((cb) => cb());
}

// Put inside a <Link>: while that link is loading its page, the page area shows that page's skeleton.
export function NavPending({ to }: { to: string }) {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    setTarget(to);
    return () => setTarget(null);
  }, [pending, to]);
  return null;
}

// Wraps the page area. The moment a link is clicked its skeleton covers the old page, so the person
// sees the new page arriving where it will appear, not a spinner beside the link.
export function ContentShell({ children }: { children: React.ReactNode }) {
  const heading = useSyncExternalStore(subscribe, () => target, () => null);
  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      {children}
      {heading && <div className="absolute inset-0 z-20 overflow-hidden bg-ink">{skeletonFor(heading)}</div>}
    </div>
  );
}
