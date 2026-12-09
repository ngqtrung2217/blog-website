import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { CategoryCard } from "@/components/category-card";
import { Pagination } from "@/components/pagination";
import { PostCard } from "@/components/post-card";
import { SectionHeading } from "@/components/section-heading";
import { routing } from "@/i18n/routing";
import {
  collectCategoryIds,
  findCategoryByPath,
  flattenCategoryTree,
  getCategoryBreadcrumb,
} from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { getPosts } from "@/lib/queries/posts";
import {
  categoryPath,
  getCategoryDescription,
  getCategoryName,
  type Locale,
} from "@/lib/types";

const SEGMENT_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POSTS_PER_PAGE = 9;

async function getTreeWithCounts(locale: Locale) {
  return getCategoryTreeWithCounts(locale);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; path: string[] }>;
}): Promise<Metadata> {
  const { locale, path } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const segments = (path ?? []).map((segment) => segment.trim());
  if (
    segments.length === 0 ||
    segments.some((segment) => !SEGMENT_PATTERN.test(segment))
  ) {
    return { title: "404" };
  }

  const tree = await getTreeWithCounts(locale as Locale);
  const node = findCategoryByPath(tree, segments);
  if (!node) return { title: "404" };

  const localizedPath = `/${locale}/categories/${node.path.join("/")}`;

  return {
    title: getCategoryName(node, locale as Locale),
    description:
      getCategoryDescription(node, locale as Locale) || undefined,
    alternates: {
      canonical: localizedPath,
      languages: {
        vi: `/vi/categories/${node.path.join("/")}`,
        en: `/en/categories/${node.path.join("/")}`,
      },
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; path: string[] }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { locale: rawLocale, path } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const segments = (path ?? []).map((segment) => segment.trim());
  if (
    segments.length === 0 ||
    segments.some((segment) => !SEGMENT_PATTERN.test(segment))
  ) {
    notFound();
  }

  const sp = await searchParams;
  const pageParam = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);

  const [t, tCommon, tree] = await Promise.all([
    getTranslations("categories"),
    getTranslations("common"),
    getTreeWithCounts(locale),
  ]);

  const node = findCategoryByPath(tree, segments);
  if (!node) notFound();

  const categoryIds = collectCategoryIds(node);
  const { posts, totalPages } = await getPosts({
    locale,
    page,
    perPage: POSTS_PER_PAGE,
    categoryIds,
  });

  if (page > totalPages) notFound();

  const allCategories = flattenCategoryTree(tree);
  const categoryById = new Map(allCategories.map((entry) => [entry.id, entry]));

  const crumbs: Crumb[] = [
    { label: tCommon("home"), href: "/" },
    { label: t("title"), href: "/categories" },
  ];
  for (const ancestor of getCategoryBreadcrumb(tree, node)) {
    crumbs.push({
      label: getCategoryName(ancestor, locale),
      href: categoryPath(ancestor),
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Breadcrumbs items={crumbs} />

      <header className="mt-5 border-b border-border pb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
              {node.path.join(" / ")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {getCategoryName(node, locale)}
            </h1>
            {getCategoryDescription(node, locale) && (
              <p className="mt-3 max-w-2xl text-muted">
                {getCategoryDescription(node, locale)}
              </p>
            )}
          </div>
          <p className="font-mono text-xs text-muted">
            {t("postCount", { count: node.postCount })}
          </p>
        </div>
      </header>

      {node.children.length > 0 && (
        <section className="mt-8">
          <SectionHeading kicker={t("subcategories")} />
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {node.children.map((child) => (
              <CategoryCard
                key={child.id}
                node={child}
                locale={locale}
                postCountLabel={(count) => t("postCount", { count })}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <SectionHeading kicker={t("postsIn", { category: getCategoryName(node, locale) })} />

        {posts.length > 0 ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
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
            <Inbox className="mx-auto size-8 text-muted" aria-hidden />
            <p className="mt-4 text-sm text-muted">{t("empty")}</p>
          </div>
        )}
      </section>

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath={categoryPath(node)}
        labels={{
          previous: tCommon("previousPage"),
          next: tCommon("nextPage"),
        }}
      />
    </div>
  );
}
