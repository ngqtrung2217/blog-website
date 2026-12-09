import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { PostCard } from "@/components/post-card";
import { TagPill } from "@/components/tag-pill";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { getPosts, getTagsWithCounts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "nav" });

  return {
    title: t("posts"),
    alternates: {
      canonical: `/${locale}/posts`,
      languages: {
        vi: "/vi/posts",
        en: "/en/posts",
      },
    },
  };
}

export default async function PostsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[]; tag?: string | string[] }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const sp = await searchParams;
  const pageParam = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const tagParam = Array.isArray(sp.tag) ? sp.tag[0] : sp.tag;

  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const tag = tagParam?.trim().slice(0, 40) || undefined;

  const t = await getTranslations("nav");
  const tCommon = await getTranslations("common");
  const tHome = await getTranslations("home");

  const [{ posts, total, totalPages }, tags, categoryTree] = await Promise.all([
    getPosts({ locale, page, tag }),
    getTagsWithCounts(locale),
    getCategoryTreeWithCounts(locale),
  ]);

  if (page > totalPages) notFound();

  const categoryById = new Map(
    flattenCategoryTree(categoryTree).map((node) => [node.id, node]),
  );

  const chipClass =
    "inline-flex items-center rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted transition-colors hover:border-accent/50 hover:text-accent";

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="border-b border-border pb-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
              {t("posts")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {t("posts")}
            </h1>
          </div>
          <p className="font-mono text-xs text-muted">
            {total} {tHome("statPosts")}
          </p>
        </div>

        {tags.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href="/posts"
              className={
                !tag
                  ? "inline-flex items-center rounded-full border border-accent/50 bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] text-accent"
                  : chipClass
              }
            >
              {tCommon("all")}
            </Link>
            {tags.map((item) => (
              <TagPill
                key={item.tag}
                tag={item.tag}
                active={item.tag === tag}
              />
            ))}
          </div>
        )}
      </header>

      {posts.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-card p-10 text-center sm:p-14">
          <Inbox className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-4 text-sm text-muted">{tHome("empty")}</p>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/posts"
        params={{ tag }}
        labels={{
          previous: tCommon("previousPage"),
          next: tCommon("nextPage"),
        }}
      />
    </div>
  );
}
