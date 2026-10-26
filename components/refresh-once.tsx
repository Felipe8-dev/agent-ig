"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reloads the page's data once after a short wait: used while something is being filled in behind the scenes
// (profiles fetched from Instagram), so the people appear without the person pressing anything.
export function RefreshOnce({ afterMs = 5000 }: { afterMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setTimeout(() => router.refresh(), afterMs);
    return () => clearTimeout(id);
  }, [router, afterMs]);
  return null;
}
