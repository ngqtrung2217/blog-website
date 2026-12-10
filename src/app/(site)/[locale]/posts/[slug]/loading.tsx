export default function PostLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 sm:px-6 sm:pt-16">
      <div className="h-3 w-56 animate-pulse rounded bg-border" />
      <div className="mt-6 h-4 w-24 animate-pulse rounded-full bg-border" />
      <div className="mt-4 space-y-3">
        <div className="h-12 w-full animate-pulse rounded bg-border" />
        <div className="h-12 w-4/5 animate-pulse rounded bg-border" />
      </div>
      <div className="mt-5 h-4 w-2/3 animate-pulse rounded bg-border" />

      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="size-9 animate-pulse rounded-full bg-border" />
        <div className="space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-border" />
          <div className="h-3 w-36 animate-pulse rounded bg-border" />
        </div>
      </div>

      <div className="mt-10 space-y-4">
        {Array.from({ length: 10 }).map((_, index) => (
          <div
            key={index}
            className="h-4 animate-pulse rounded bg-border"
            style={{ width: `${92 - (index % 4) * 8}%` }}
          />
        ))}
      </div>
    </div>
  );
}
