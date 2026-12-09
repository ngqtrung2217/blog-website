import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

export function Pagination({
  page,
  totalPages,
  basePath,
  params = {},
  labels,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
  labels: { previous: string; next: string };
}) {
  if (totalPages <= 1) return null;

  function hrefFor(target: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    if (target > 1) search.set("page", String(target));
    else search.delete("page");
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  }

  const linkClass =
    "inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground";
  const disabledClass =
    "inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm opacity-40";

  return (
    <nav
      className="mt-10 flex items-center justify-between gap-4"
      aria-label="Pagination"
    >
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={linkClass} rel="prev">
          <ChevronLeft className="size-4" aria-hidden />
          {labels.previous}
        </Link>
      ) : (
        <span className={cn(disabledClass)} aria-disabled>
          <ChevronLeft className="size-4" aria-hidden />
          {labels.previous}
        </span>
      )}

      <span className="font-mono text-xs text-muted">
        {page} / {totalPages}
      </span>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={linkClass} rel="next">
          {labels.next}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cn(disabledClass)} aria-disabled>
          {labels.next}
          <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
