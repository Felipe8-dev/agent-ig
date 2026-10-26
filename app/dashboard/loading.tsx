import { Spinner } from "@/components/spinner";

// Shown the instant a panel page is requested, until its data arrives.
export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10" aria-busy>
      <div className="flex items-center gap-3" role="status">
        <Spinner className="size-5 text-limetext" />
        <span className="text-sm text-muted">Cargando…</span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-panel" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-panel" />
      </div>
      <div className="flex flex-col">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line/60 py-3.5">
            <span className="size-9 animate-pulse rounded-full bg-panel" />
            <span className="flex flex-1 flex-col gap-2">
              <span className="h-3.5 w-1/3 animate-pulse rounded bg-panel" />
              <span className="h-3 w-2/3 animate-pulse rounded bg-panel" />
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
