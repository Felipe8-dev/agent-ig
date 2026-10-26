import { Spinner } from "@/components/spinner";

// The inbox's own frame, so opening it from the menu shows its shape at once instead of a blank page.
export default function Loading() {
  return (
    <main className="flex min-h-0 flex-1 flex-col lg:h-screen" aria-busy>
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        {[88, 72, 96, 120].map((w) => (
          <span key={w} className="h-9 animate-pulse rounded-lg bg-panel" style={{ width: w }} />
        ))}
        <span className="ml-auto inline-flex items-center gap-2 text-xs text-muted" role="status">
          <Spinner className="size-3.5 text-limetext" /> Cargando…
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <section className="flex w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0">
          <div className="flex flex-col gap-3 border-b border-line p-4">
            <div className="h-7 w-44 animate-pulse rounded-lg bg-panel" />
            <div className="h-10 animate-pulse rounded-lg bg-panel" />
          </div>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-3 border-b border-line/60 px-4 py-3.5">
              <span className="size-11 animate-pulse rounded-full bg-panel" />
              <span className="flex flex-1 flex-col justify-center gap-2">
                <span className="h-3.5 w-1/2 animate-pulse rounded bg-panel" />
                <span className="h-3 w-4/5 animate-pulse rounded bg-panel" />
              </span>
            </div>
          ))}
        </section>
        <section className="hidden flex-1 lg:block" />
      </div>
    </main>
  );
}
