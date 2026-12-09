import { Feed } from "feed";
import { getSiteUrl, siteConfig } from "@/config/site";
import { isLocale, type Locale } from "@/i18n/routing";
import { getAllPublishedPosts } from "@/lib/queries/posts";
import { getLocalizedPost, type Post } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) {
    return new Response("Not found", { status: 404 });
  }
  const locale = rawLocale as Locale;
  const base = getSiteUrl();

  let posts: Post[] = [];
  try {
    posts = await getAllPublishedPosts(locale);
  } catch {
    posts = [];
  }

  const feed = new Feed({
    title:
      locale === "vi"
        ? `${siteConfig.name} — Bài viết`
        : `${siteConfig.name} — Posts`,
    description:
      locale === "vi"
        ? "Ghi chú về kỹ thuật phần mềm và bảo mật."
        : "Notes on software engineering and security.",
    id: `${base}/${locale}`,
    link: `${base}/${locale}`,
    language: locale,
    copyright: `© ${new Date().getFullYear()} ${siteConfig.name}`,
    updated:
      posts.length > 0 && posts[0].published_at
        ? new Date(posts[0].published_at)
        : new Date(),
    feedLinks: {
      rss2: `${base}/${locale}/rss.xml`,
    },
    author: {
      name: siteConfig.author,
      link: `${base}/${locale}/about`,
    },
  });

  for (const post of posts) {
    const { title, excerpt } = getLocalizedPost(post, locale);
    const link = `${base}/${locale}/posts/${post.slug}`;

    feed.addItem({
      title,
      link,
      id: link,
      description: excerpt || undefined,
      date: new Date(post.published_at ?? post.created_at),
      category: post.tags.map((name) => ({ name })),
    });
  }

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
