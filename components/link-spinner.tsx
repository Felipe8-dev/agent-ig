"use client";

import { useLinkStatus } from "next/link";
import { Spinner } from "./spinner";

// Put inside a <Link>: shows a spinner while that link's page is loading. The slot keeps its size, so the
// text around it does not move.
export function LinkSpinner({ className = "size-3.5", reserve = true }: { className?: string; reserve?: boolean }) {
  const { pending } = useLinkStatus();
  if (!reserve && !pending) return null;
  return (
    <span aria-hidden className={`inline-grid shrink-0 place-items-center transition-opacity ${className} ${pending ? "opacity-100" : "opacity-0"}`}>
      {pending && <Spinner className={className} />}
    </span>
  );
}
