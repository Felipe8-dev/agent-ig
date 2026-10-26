"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

// A short confirmation that leaves by itself. It arrives with a query flag after a redirect, so on dismissing it
// the flag is dropped from the URL and a reload does not show it again.
export function FlashToast({ message, durationMs = 3500 }: { message: string; durationMs?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hide = setTimeout(() => setVisible(false), durationMs);
    const clean = setTimeout(() => router.replace(pathname, { scroll: false }), durationMs + 400);
    return () => {
      clearTimeout(hide);
      clearTimeout(clean);
    };
  }, [durationMs, pathname, router]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 transition duration-300 ${
        visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      <div className="pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-xl border border-line bg-panel py-3 pl-4 pr-5 text-sm shadow-2xl shadow-black/40">
        <span className="grid size-6 place-items-center rounded-full bg-lime text-onlime">
          <Icon name="check" className="size-3.5" />
        </span>
        {message}
        <span
          className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-lime"
          style={{ animation: `shrink ${durationMs}ms linear forwards` }}
          aria-hidden
        />
      </div>
    </div>
  );
}
