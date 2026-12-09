import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { PostCard } from "@/components/post-card";
import { TagPill } from "@/components/tag-pill";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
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

  const [{ posts, totalPages }, tags] = await Promise.all([
    getPosts({ locale, page, tag }),
    getTagsWithCounts(locale),
  ]);

  if (page > totalPages) notFound();

  const chipClass =
    "inline-flex items-center rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted transition-colors hover:border-accent/50 hover:text-accent";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="border-b border-border pb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("posts")}
        </h1>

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
      </header>

      <div className="mt-2">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} locale={locale} />
        ))}
        {posts.length === 0 && (
          <p className="py-10 text-sm text-muted">{tCommon("error")}</p>
        )}
      </div>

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
