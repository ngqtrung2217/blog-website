import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { CategoryBadge } from "@/components/category-badge";
import { CommentSection } from "@/components/comments/comment-section";
import { CoverImage } from "@/components/cover-image";
import { Markdown } from "@/components/markdown";
import { AuthorBox } from "@/components/post/author-box";
import { PostNav } from "@/components/post/post-nav";
import { ReadingProgress } from "@/components/post/reading-progress";
import { RelatedPosts } from "@/components/post/related-posts";
import { ShareButtons } from "@/components/post/share-buttons";
import { TableOfContents } from "@/components/post/table-of-contents";
import { ViewTracker } from "@/components/post/view-tracker";
import { TagPill } from "@/components/tag-pill";
import { getSiteUrl, siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  flattenCategoryTree,
  getCategoryBreadcrumb,
  isCategoryEffectivelyPublic,
} from "@/lib/category-tree";
import { getCategoryTree } from "@/lib/queries/categories";
import {
  getAdjacentPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/queries/posts";
import {
  categoryPath,
  getCategoryName,
  getLocalizedPost,
  hasLocaleContent,
  type Locale,
} from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { readingTimeMinutes } from "@/lib/utils/reading-time";
import { extractToc } from "@/lib/utils/toc";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const post = await getPostBySlug(slug, locale as Locale);
  if (!post) return { title: "404" };

  const { title, excerpt } = getLocalizedPost(post, locale as Locale);

  const languages: Record<string, string> = {};
  if (hasLocaleContent(post, "vi")) {
    languages.vi = `/vi/posts/${post.slug}`;
  }
  if (hasLocaleContent(post, "en")) {
    languages.en = `/en/posts/${post.slug}`;
  }

  return {
    title,
    description: excerpt || undefined,
    alternates: {
      canonical: `/${locale}/posts/${post.slug}`,
      languages,
    },
    openGraph: {
      type: "article",
      title,
      description: excerpt || undefined,
      url: `/${locale}/posts/${post.slug}`,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      tags: post.tags,
      images: [
        {
          url: `/${locale}/posts/${post.slug}/og`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: excerpt || undefined,
      images: [`/${locale}/posts/${post.slug}/og`],
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const post = await getPostBySlug(slug, locale);
  if (!post) notFound();

  const { title, excerpt, content } = getLocalizedPost(post, locale);
  const minutes = readingTimeMinutes(content);
  const toc = extractToc(content);

  const [t, tCommon, tNav] = await Promise.all([
    getTranslations("post"),
    getTranslations("common"),
    getTranslations("nav"),
  ]);

  const [related, adjacent, categoryTree] = await Promise.all([
    getRelatedPosts(post, locale),
    getAdjacentPosts(post, locale),
    getCategoryTree(),
  ]);

  const allCategories = flattenCategoryTree(categoryTree);
  const categoryById = new Map(allCategories.map((node) => [node.id, node]));
  const category = post.category_id
    ? (allCategories.find((node) => node.id === post.category_id) ?? null)
    : null;
  const isPrivatePost =
    post.visibility === "private" ||
    (category ? !isCategoryEffectivelyPublic(category, categoryById) : false);

  const crumbs: Crumb[] = [
    { label: tCommon("home"), href: "/" },
    { label: tNav("posts"), href: "/posts" },
  ];
  if (category) {
    for (const ancestor of getCategoryBreadcrumb(categoryTree, category)) {
      crumbs.push({
        label: getCategoryName(ancestor, locale),
        href: categoryPath(ancestor),
      });
    }
  }

  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const hasTranslation = hasLocaleContent(post, otherLocale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: excerpt || undefined,
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at,
    inLanguage: locale,
    articleSection: category ? getCategoryName(category, locale) : undefined,
    author: { "@type": "Person", name: siteConfig.author },
    image: `${getSiteUrl()}/${locale}/posts/${post.slug}/og`,
    mainEntityOfPage: `${getSiteUrl()}/${locale}/posts/${post.slug}`,
    keywords: post.tags.join(", "),
  };

  return (
    <article className="relative">
      <ReadingProgress />
      <ViewTracker postId={post.id} locale={locale} />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(70%_90%_at_50%_0%,var(--accent-soft),transparent_75%)]"
      />

      <header className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 sm:pt-14">
        <Breadcrumbs items={crumbs} />

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {category && <CategoryBadge category={category} locale={locale} />}
          {isPrivatePost && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-700 dark:text-amber-300">
              <Lock className="size-3" aria-hidden />
              Riêng tư
            </span>
          )}
        </div>

        <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
          {title}
        </h1>

        {excerpt && (
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted sm:text-xl">
            {excerpt}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/70 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <Avatar
              src={siteConfig.avatar}
              name={siteConfig.author}
              className="size-9"
            />
            <div className="leading-tight">
              <p className="text-sm font-medium">{siteConfig.author}</p>
              <p className="mt-1 font-mono text-[11px] text-muted">
                {formatDate(post.published_at, locale)}
                <span aria-hidden> · </span>
                {t("minRead", { minutes })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ShareButtons title={title} />
            {hasTranslation && (
              <Link
                href={`/posts/${post.slug}`}
                locale={otherLocale}
                className="rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wide text-accent transition-colors hover:border-accent/50"
              >
                {otherLocale === "en" ? "English" : "Tiếng Việt"}
              </Link>
            )}
          </div>
        </div>

        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <TagPill key={tag} tag={tag} />
            ))}
          </div>
        )}
      </header>

      {post.cover_image_url && (
        <figure className="relative mx-auto mt-10 max-w-5xl px-4 sm:px-6">
          <div className="aspect-[2/1] overflow-hidden rounded-3xl border border-border shadow-sm">
            <CoverImage
              src={post.cover_image_url}
              alt={title}
              tag={post.tags[0]}
              priority
            />
          </div>
        </figure>
      )}

      <div className="mx-auto mt-12 grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,760px)_260px] lg:justify-center">
        <div className="min-w-0">
          {toc.length >= 2 && (
            <details className="mb-8 rounded-xl border border-border bg-card p-4 lg:hidden">
              <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-wide text-muted">
                {t("toc")}
              </summary>
              <ul className="mt-3 space-y-1.5">
                {toc.map((item) => (
                  <li
                    key={item.id}
                    className={item.depth === 3 ? "pl-4" : ""}
                  >
                    <a
                      href={`#${item.id}`}
                      className="text-sm text-muted transition-colors hover:text-accent"
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <Markdown content={content} />

          <AuthorBox locale={locale} />
          <PostNav
            previous={adjacent.previous}
            next={adjacent.next}
            locale={locale}
          />
          <RelatedPosts
            posts={related}
            locale={locale}
            categories={allCategories}
          />
          <CommentSection postId={post.id} locale={locale} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-2xl border border-border bg-card p-4">
              <TableOfContents items={toc} />
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <ShareButtons title={title} />
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
