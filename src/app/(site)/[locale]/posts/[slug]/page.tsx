import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CommentSection } from "@/components/comments/comment-section";
import { CoverImage } from "@/components/cover-image";
import { Markdown } from "@/components/markdown";
import { PostMeta } from "@/components/post-meta";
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
  getAdjacentPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/queries/posts";
import {
  getLocalizedPost,
  hasLocaleContent,
  type Locale,
} from "@/lib/types";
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

  const t = await getTranslations("post");

  const [related, adjacent] = await Promise.all([
    getRelatedPosts(post, locale),
    getAdjacentPosts(post, locale),
  ]);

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
    author: { "@type": "Person", name: siteConfig.author },
    // Always use the generated PNG (social platforms don't render SVG covers).
    image: `${getSiteUrl()}/${locale}/posts/${post.slug}/og`,
    mainEntityOfPage: `${getSiteUrl()}/${locale}/posts/${post.slug}`,
    keywords: post.tags.join(", "),
  };

  return (
    <article>
      <ReadingProgress />
      <ViewTracker postId={post.id} locale={locale} />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="mx-auto max-w-3xl px-4 pt-12 sm:px-6 sm:pt-16">
        <Link
          href="/posts"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          {t("backToPosts")}
        </Link>

        <h1 className="mt-5 text-3xl font-bold leading-[1.15] tracking-tight sm:text-5xl">
          {title}
        </h1>

        {excerpt && (
          <p className="mt-4 text-lg leading-relaxed text-muted">{excerpt}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <PostMeta date={post.published_at} minutes={minutes} locale={locale} />
          <ShareButtons title={title} />
          {hasTranslation && (
            <Link
              href={`/posts/${post.slug}`}
              locale={otherLocale}
              className="font-mono text-[11px] uppercase tracking-wide text-accent hover:underline"
            >
              {otherLocale === "en" ? "English" : "Tiếng Việt"}
            </Link>
          )}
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
        <figure className="mx-auto mt-10 max-w-5xl px-4 sm:px-6">
          <div className="aspect-[21/10] overflow-hidden rounded-2xl border border-border">
            <CoverImage
              src={post.cover_image_url}
              alt={title}
              tag={post.tags[0]}
              priority
            />
          </div>
        </figure>
      )}

      <div className="mx-auto mt-10 grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 lg:max-w-[760px]">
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
          <PostNav previous={adjacent.previous} next={adjacent.next} locale={locale} />
          <RelatedPosts posts={related} locale={locale} />
          <CommentSection postId={post.id} locale={locale} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <TableOfContents items={toc} />
          </div>
        </aside>
      </div>
    </article>
  );
}
