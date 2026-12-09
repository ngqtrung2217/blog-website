import { Hash } from "lucide-react";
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

  const [t, tags] = await Promise.all([
    getTranslations("tags"),
    getTagsWithCounts(locale),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="border-b border-border pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
          {t("title")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-2xl text-muted">{t("subtitle")}</p>
      </header>

      {tags.length > 0 ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tags.map(({ tag, count }) => (
            <Link
              key={tag}
              href={`/tags/${encodeURIComponent(tag)}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-accent/40"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <Hash className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="truncate font-mono text-sm transition-colors group-hover:text-accent">
                  {tag}
                </span>
              </span>
              <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted">
                {count}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">{t("empty")}</p>
      )}
    </div>
  );
}
