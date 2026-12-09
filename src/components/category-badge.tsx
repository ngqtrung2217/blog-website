import { Link } from "@/i18n/navigation";
import {
  categoryPath,
  getCategoryName,
  type CategoryNode,
  type Locale,
} from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export function CategoryBadge({
  category,
  locale,
  className,
}: {
  category: Pick<CategoryNode, "name_vi" | "name_en" | "path">;
  locale: Locale;
  className?: string;
}) {
  return (
    <Link
      href={categoryPath(category)}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] text-accent transition-colors hover:border-accent/60",
        className,
      )}
    >
      {getCategoryName(category, locale)}
    </Link>
  );
}
