import { Inbox } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PostCard } from "@/components/post-card";
import { routing } from "@/i18n/routing";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { getPosts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

function decodeTag(raw: string): string {
  try {
    return decodeURIComponent(raw).trim().slice(0, 40);
  } catch {
    return raw.trim().slice(0, 40);
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tag: string }>;
}): Promise<Metadata> {
  const { locale, tag } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const decoded = decodeTag(tag);
  const t = await getTranslations({ locale, namespace: "tags" });

  return {
    title: t("postsTagged", { tag: decoded }),
    alternates: {
      canonical: `/${locale}/tags/${encodeURIComponent(decoded)}`,
      languages: {
        vi: `/vi/tags/${encodeURIComponent(decoded)}`,
        en: `/en/tags/${encodeURIComponent(decoded)}`,
      },
    },
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ locale: string; tag: string }>;
}) {
  const { locale: rawLocale, tag: rawTag } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const tag = decodeTag(rawTag);
  if (!tag) notFound();

  const [t, tCommon, categoryTree, { posts }] = await Promise.all([
    getTranslations("tags"),
    getTranslations("common"),
    getCategoryTreeWithCounts(locale),
    getPosts({ locale, tag, perPage: 100 }),
  ]);

  const categoryById = new Map(
    flattenCategoryTree(categoryTree).map((node) => [node.id, node]),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Breadcrumbs
        items={[
          { label: tCommon("home"), href: "/" },
          { label: t("title"), href: "/tags" },
          { label: `#${tag}` },
        ]}
      />

      <header className="mt-5 border-b border-border pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
          {t("title")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {t("postsTagged", { tag })}
        </h1>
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
          <p className="mt-4 text-sm text-muted">{t("empty")}</p>
        </div>
      )}
    </div>
  );
}
