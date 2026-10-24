export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 lg:px-8">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-panel" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-panel" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-panel" />
    </main>
  );
}
