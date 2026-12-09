import { ArrowRight, Inbox, Rss } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { CategoryCard } from "@/components/category-card";
import { PostCard } from "@/components/post-card";
import { SectionHeading } from "@/components/section-heading";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getCategoryTreeWithCounts } from "@/lib/queries/categories";
import { getFeaturedPost, getPosts, getTagsWithCounts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  return {
    alternates: {
      canonical: `/${locale}`,
      languages: { vi: "/vi", en: "/en" },
    },
  };
}

const numberFormatter = new Intl.NumberFormat("vi-VN");

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [t, tCat, tTags, tAbout] = await Promise.all([
    getTranslations("home"),
    getTranslations("categories"),
    getTranslations("tags"),
    getTranslations("about"),
  ]);

  const [featured, postResults, categoryTree, tags] = await Promise.all([
    getFeaturedPost(locale),
    getPosts({ locale, perPage: 7 }),
    getCategoryTreeWithCounts(locale),
    getTagsWithCounts(locale),
  ]);

  const { posts, total } = postResults;
  const allCategories = flattenCategoryTree(categoryTree);
  const categoryById = new Map(allCategories.map((node) => [node.id, node]));
  const rest = posts.filter((post) => post.id !== featured?.id).slice(0, 6);
  const latestThree = posts.slice(0, 3);

  const stats = [
    { value: total, label: t("statPosts") },
    { value: allCategories.length, label: t("statCategories") },
    { value: tags.length, label: t("statTags") },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(60%_60%_at_15%_10%,var(--accent-soft),transparent_70%),radial-gradient(40%_50%_at_90%_20%,color-mix(in_oklab,var(--accent)_12%,transparent),transparent_70%)]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.35fr_1fr] lg:py-24">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">
              {siteConfig.tagline}
            </p>
            <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {t("greeting")}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              {t("intro")}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/posts"
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
              >
                {t("latest")}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
              >
                {tAbout("title")}
              </Link>
              <a
                href={`/${locale}/rss.xml`}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 font-mono text-xs text-muted transition-colors hover:text-foreground"
              >
                <Rss className="size-3.5" aria-hidden />
                RSS
              </a>
            </div>

            {total > 0 && (
              <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-6">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="font-mono text-[11px] uppercase tracking-wide text-muted">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
                      {numberFormatter.format(stat.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Profile / terminal card — dữ liệu thật */}
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/10 via-transparent to-sky-500/10 blur-2xl"
            />
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Avatar
                  src={siteConfig.avatar}
                  name={siteConfig.author}
                  className="size-12"
                />
                <div>
                  <p className="font-semibold">{siteConfig.author}</p>
                  <p className="font-mono text-[11px] uppercase tracking-wide text-muted">
                    {siteConfig.tagline}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-[#0b0b0c] p-4 font-mono text-[12px] leading-relaxed text-zinc-300 ring-1 ring-white/10">
                <p>
                  <span className="text-emerald-400">$</span> whoami
                </p>
                <p className="text-zinc-400">student</p>
                <p className="mt-3">
                  <span className="text-emerald-400">$</span> ls latest/
                </p>
                {latestThree.length > 0 ? (
                  <ul className="space-y-1">
                    {latestThree.map((post) => (
                      <li key={post.id} className="truncate text-zinc-400">
                        <Link
                          href={`/posts/${post.slug}`}
                          className="transition-colors hover:text-zinc-100"
                        >
                          {locale === "vi"
                            ? post.title_vi
                            : post.title_en}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-zinc-500">{t("emptyHint")}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-muted">
                <span>{t("recent")}</span>
                <Link
                  href="/posts"
                  className="text-accent transition-colors hover:underline"
                >
                  {t("allPosts")} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <PostCard
            post={featured}
            locale={locale}
            category={
              featured.category_id
                ? categoryById.get(featured.category_id) ?? null
                : null
            }
            featured
            featuredLabel={t("featured")}
          />
        </section>
      )}

      {/* Categories */}
      {categoryTree.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <SectionHeading
              kicker={t("browseCategories")}
              actionHref="/categories"
              actionLabel={t("allCategories")}
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categoryTree.map((node) => (
                <CategoryCard
                  key={node.id}
                  node={node}
                  locale={locale}
                  postCountLabel={(count) => tCat("postCount", { count })}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <SectionHeading
            kicker={t("latest")}
            actionHref="/posts"
            actionLabel={t("allPosts")}
          />

          {rest.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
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
            <div className="mt-6 rounded-3xl border border-dashed border-border bg-card p-10 text-center sm:p-16">
              <Inbox className="mx-auto size-8 text-muted" aria-hidden />
              <h2 className="mt-4 text-xl font-semibold tracking-tight">
                {t("empty")}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                {t("emptyHint")}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Tags */}
      {tags.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <SectionHeading
              kicker={t("browseTags")}
              actionHref="/tags"
              actionLabel={tTags("title")}
            />
            <div className="mt-6 flex flex-wrap gap-2">
              {tags.slice(0, 18).map(({ tag, count }) => (
                <Link
                  key={tag}
                  href={`/tags/${encodeURIComponent(tag)}`}
                  className="group inline-flex items-baseline gap-2 rounded-xl border border-border bg-card px-3.5 py-2 transition-colors hover:border-accent/40"
                >
                  <span className="font-mono text-sm transition-colors group-hover:text-accent">
                    #{tag}
                  </span>
                  <span className="font-mono text-[10px] text-muted">{count}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
