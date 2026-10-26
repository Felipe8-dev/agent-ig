// What each panel page looks like while it loads: its own frame, with grey blocks where the content will be.
// Used by the loading.tsx files and by the overlay that appears the instant a link is clicked.

const bar = "animate-pulse rounded bg-panel";

export function GenericSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10" aria-busy>
      <div className="flex flex-col gap-2">
        <div className={`${bar} h-8 w-48 rounded-lg`} />
        <div className={`${bar} h-4 w-80 max-w-full`} />
      </div>
      <div className="flex gap-12">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className={`${bar} h-10 w-14 rounded-lg`} />
            <div className={`${bar} h-3 w-24`} />
          </div>
        ))}
      </div>
      <div className="flex flex-col">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line/60 py-3.5">
            <span className="size-9 animate-pulse rounded-full bg-panel" />
            <span className="flex flex-1 flex-col gap-2">
              <span className={`${bar} h-3.5 w-1/3`} />
              <span className={`${bar} h-3 w-2/3`} />
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}

export function BotsSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10" aria-busy>
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className={`${bar} h-8 w-40 rounded-lg`} />
          <div className={`${bar} h-4 w-72 max-w-full`} />
        </div>
        <div className={`${bar} h-10 w-32 rounded-lg`} />
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="h-11 border-b border-line bg-raised" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0">
            <span className="size-8 animate-pulse rounded-full bg-panel" />
            <span className={`${bar} h-3.5 w-36`} />
            <span className={`${bar} ml-auto h-6 w-20 rounded-full`} />
            <span className={`${bar} hidden h-3.5 w-28 sm:block`} />
          </div>
        ))}
      </div>
    </main>
  );
}

export function AccountSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10" aria-busy>
      <div className="flex items-center gap-5">
        <span className="size-16 animate-pulse rounded-full bg-panel" />
        <div className="flex flex-col gap-2">
          <div className={`${bar} h-8 w-44 rounded-lg`} />
          <div className={`${bar} h-4 w-72 max-w-full`} />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 rounded-3xl bg-panel p-5">
            <span className="size-12 animate-pulse rounded-2xl bg-raised" />
            <span className="flex flex-1 flex-col gap-2">
              <span className="h-4 w-32 animate-pulse rounded bg-raised" />
              <span className="h-3 w-56 max-w-full animate-pulse rounded bg-raised" />
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}

export function BotEditorSkeleton() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10" aria-busy>
      <div className="flex flex-col gap-4">
        <div className={`${bar} h-4 w-24`} />
        <div className={`${bar} h-9 w-64 rounded-lg`} />
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div className="flex flex-col gap-6">
          <div className="flex gap-3 border-b border-line pb-3">
            {[110, 100, 60].map((w) => (
              <span key={w} className={`${bar} h-5`} style={{ width: w }} />
            ))}
          </div>
          {[56, 160, 120, 56].map((h, i) => (
            <div key={i} className="flex flex-col gap-2">
              <span className={`${bar} h-4 w-32`} />
              <span className="animate-pulse rounded-xl bg-panel" style={{ height: h }} />
            </div>
          ))}
        </div>
        <div className="mx-auto h-[640px] w-full max-w-[390px] animate-pulse rounded-[3.4rem] bg-panel" />
      </div>
    </main>
  );
}

export function InboxSkeleton() {
  return (
    <main className="flex min-h-0 flex-1 lg:h-screen" aria-busy>
      <section className="flex w-full flex-col border-r border-line lg:w-[400px] lg:shrink-0">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className={`${bar} h-8 w-44 rounded-lg`} />
          <div className="h-10 animate-pulse rounded-lg bg-panel" />
        </div>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex gap-3 border-b border-line/60 px-4 py-3.5">
            <span className="size-11 animate-pulse rounded-full bg-panel" />
            <span className="flex flex-1 flex-col justify-center gap-2">
              <span className={`${bar} h-3.5 w-1/2`} />
              <span className={`${bar} h-3 w-4/5`} />
            </span>
          </div>
        ))}
      </section>
      <section className="hidden min-w-0 flex-1 flex-col lg:flex">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          {[88, 72, 96, 120].map((w) => (
            <span key={w} className="h-9 animate-pulse rounded-lg bg-panel" style={{ width: w }} />
          ))}
        </div>
      </section>
    </main>
  );
}

// The chat pane: header with the person, a few bubbles.
export function DetailSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="size-10 animate-pulse rounded-full bg-raised" />
        <span className="h-4 w-40 animate-pulse rounded bg-raised" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 px-4 py-5">
        <span className="h-9 w-2/5 animate-pulse self-start rounded-2xl bg-raised" />
        <span className="h-9 w-1/3 animate-pulse self-end rounded-2xl bg-raised" />
        <span className="h-9 w-1/2 animate-pulse self-start rounded-2xl bg-raised" />
        <span className="h-9 w-1/4 animate-pulse self-end rounded-2xl bg-raised" />
      </div>
    </div>
  );
}

// The skeleton that matches where a link is going.
export function skeletonFor(to: string) {
  const path = to.split("?")[0].replace(/\/$/, "");
  if (path === "/dashboard/conversaciones") return <InboxSkeleton />;
  if (path === "/dashboard/bots" || path === "/dashboard/contactos") return <BotsSkeleton />;
  if (path === "/dashboard/cuenta") return <AccountSkeleton />;
  if (path.startsWith("/dashboard/bot/")) return <BotEditorSkeleton />;
  return <GenericSkeleton />;
}
