import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getTagsWithCounts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "tags" });

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: `/${locale}/tags`,
      languages: { vi: "/vi/tags", en: "/en/tags" },
    },
  };
}

export default async function TagsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const t = await getTranslations("tags");
  const tags = await getTagsWithCounts(locale);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </header>

      {tags.length > 0 ? (
        <div className="mt-8 flex flex-wrap gap-2">
          {tags.map(({ tag, count }) => (
            <Link
              key={tag}
              href={`/tags/${encodeURIComponent(tag)}`}
              className="group inline-flex items-baseline gap-2 rounded-xl border border-border bg-card px-4 py-2.5 transition-colors hover:border-accent/40"
            >
              <span className="font-mono text-sm transition-colors group-hover:text-accent">
                #{tag}
              </span>
              <span className="font-mono text-[11px] text-muted">{count}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">{t("empty")}</p>
      )}
    </div>
  );
}
