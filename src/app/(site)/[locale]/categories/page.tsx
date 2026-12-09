import { FolderOpen } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CategoryCard } from "@/components/category-card";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "categories" });

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: `/${locale}/categories`,
      languages: {
        vi: "/vi/categories",
        en: "/en/categories",
      },
    },
  };
}

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [t, tree] = await Promise.all([
    getTranslations("categories"),
    getCategoryTreeWithCounts(locale),
  ]);

  const total = flattenCategoryTree(tree).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="border-b border-border pb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
              {t("title")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {t("title")}
            </h1>
            <p className="mt-3 max-w-2xl text-muted">{t("subtitle")}</p>
          </div>
          {total > 0 && (
            <p className="font-mono text-xs text-muted">{total}</p>
          )}
        </div>
      </header>

      {tree.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tree.map((node) => (
            <CategoryCard
              key={node.id}
              node={node}
              locale={locale}
              postCountLabel={(count) => t("postCount", { count })}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-card p-10 text-center sm:p-14">
          <FolderOpen className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-4 text-sm text-muted">{t("emptyAll")}</p>
        </div>
      )}
    </div>
  );
}
