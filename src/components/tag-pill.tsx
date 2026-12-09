import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

export function TagPill({
  tag,
  active = false,
  className,
}: {
  tag: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/tags/${encodeURIComponent(tag)}`}
      className={cn(
        "inline-flex items-center rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted transition-colors hover:border-accent/50 hover:text-accent",
        active && "border-accent/50 bg-accent-soft text-accent",
        className,
      )}
    >
      #{tag}
    </Link>
  );
}
