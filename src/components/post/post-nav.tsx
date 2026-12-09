import { ArrowLeft, ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  getLocalizedPost,
  postPath,
  type Locale,
  type Post,
} from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export async function PostNav({
  previous,
  next,
  locale,
}: {
  previous: Post | null;
  next: Post | null;
  locale: Locale;
}) {
  if (!previous && !next) return null;

  const t = await getTranslations({ locale, namespace: "post" });

  const cardClass =
    "group flex flex-col gap-1.5 rounded-xl border border-border p-4 transition-colors hover:border-accent/40";

  return (
    <nav
      className="mt-12 grid gap-4 sm:grid-cols-2"
      aria-label="Post navigation"
    >
      {previous ? (
        <Link href={postPath(previous)} className={cardClass}>
          <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted">
            <ArrowLeft className="size-3.5" aria-hidden />
            {t("previous")}
          </span>
          <span className="line-clamp-2 text-sm font-medium transition-colors group-hover:text-accent">
            {getLocalizedPost(previous, locale).title}
          </span>
        </Link>
      ) : (
        <span />
      )}

      {next ? (
        <Link
          href={postPath(next)}
          className={cn(cardClass, "sm:text-right")}
        >
          <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted sm:justify-end">
            {t("next")}
            <ArrowRight className="size-3.5" aria-hidden />
          </span>
          <span className="line-clamp-2 text-sm font-medium transition-colors group-hover:text-accent">
            {getLocalizedPost(next, locale).title}
          </span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
