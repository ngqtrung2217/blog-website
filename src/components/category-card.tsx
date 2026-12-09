import { Folder } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  categoryPath,
  getCategoryDescription,
  getCategoryName,
  type CategoryNode,
  type Locale,
} from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export function CategoryCard({
  node,
  locale,
  postCountLabel,
  className,
}: {
  node: CategoryNode;
  locale: Locale;
  postCountLabel: (count: number) => string;
  className?: string;
}) {
  const description = getCategoryDescription(node, locale);

  return (
    <Link
      href={categoryPath(node)}
      className={cn(
        "group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/40",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted">
          <Folder className="size-3.5" aria-hidden />
          {node.children.length > 0
            ? `${node.path.join(" / ")}`
            : node.slug}
        </span>
        <span className="font-mono text-[11px] text-muted">
          {postCountLabel(node.postCount)}
        </span>
      </div>

      <h3 className="mt-2 text-lg font-semibold tracking-tight transition-colors group-hover:text-accent">
        {getCategoryName(node, locale)}
      </h3>

      {description && (
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
          {description}
        </p>
      )}

      {node.children.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border pt-3">
          {node.children.slice(0, 4).map((child) => (
            <span
              key={child.id}
              className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted"
            >
              #{child.slug}
            </span>
          ))}
          {node.children.length > 4 && (
            <span className="px-1 py-0.5 font-mono text-[10px] text-muted">
              +{node.children.length - 4}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
