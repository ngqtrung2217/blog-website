import { getTranslations } from "next-intl/server";
import type { Locale } from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

export async function PostMeta({
  date,
  minutes,
  locale,
  className,
}: {
  date: string | null | undefined;
  minutes: number;
  locale: Locale;
  className?: string;
}) {
  const t = await getTranslations({ locale, namespace: "post" });

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wide text-muted",
        className,
      )}
    >
      {date && (
        <time dateTime={date}>
          {t("published", { date: formatDate(date, locale) })}
        </time>
      )}
      <span aria-hidden>·</span>
      <span>{t("minRead", { minutes })}</span>
    </div>
  );
}
