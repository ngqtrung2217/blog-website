import { Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { routing } from "@/i18n/routing";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { searchPosts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "search" });

  return {
    title: t("title"),
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const sp = await searchParams;
  const rawQuery = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const query = (rawQuery ?? "").trim().slice(0, 200);

  const [t, results, categoryTree] = await Promise.all([
    getTranslations("search"),
    query ? searchPosts(query, locale) : Promise.resolve([]),
    getCategoryTreeWithCounts(locale),
  ]);

  const categoryById = new Map(
    flattenCategoryTree(categoryTree).map((node) => [node.id, node]),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
          {t("title")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>

        <form
          action={`/${locale}/search`}
          method="get"
          className="mt-6 flex items-center gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              defaultValue={query}
              maxLength={200}
              placeholder={t("placeholder")}
              className="w-full rounded-xl border border-border bg-card py-3 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-foreground px-5 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            {t("button")}
          </button>
        </form>
      </header>

      {query ? (
        <section className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-wide text-muted">
            {t("results", { count: results.length, query })}
          </p>

          {results.length > 0 ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  locale={locale}
                  category={
                    post.category_id
                      ? categoryById.get(post.category_id) ?? null
                      : null
                  }
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-dashed border-border bg-card p-10 text-center sm:p-14">
              <SearchX className="mx-auto size-8 text-muted" aria-hidden />
              <p className="mt-4 text-sm text-muted">
                {t("noResults", { query })}
              </p>
              <p className="mx-auto mt-2 max-w-md text-xs text-muted/80">
                {t("hint")}
              </p>
            </div>
          )}
        </section>
      ) : (
        <p className="mt-8 text-sm text-muted">{t("hint")}</p>
      )}
    </div>
  );
}
