export default function SiteLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="h-3 w-24 animate-pulse rounded bg-border" />
      <div className="mt-4 h-10 w-2/3 animate-pulse rounded bg-border" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-border" />

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="aspect-[16/9] animate-pulse bg-border/60" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-20 animate-pulse rounded bg-border" />
              <div className="h-4 w-full animate-pulse rounded bg-border" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-border" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
