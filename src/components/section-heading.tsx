import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function SectionHeading({
  kicker,
  actionHref,
  actionLabel,
}: {
  kicker: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
        {kicker}
      </h2>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide text-accent hover:underline"
        >
          {actionLabel}
          <ArrowRight className="size-3" aria-hidden />
        </Link>
      )}
    </div>
  );
}
