import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getFeaturedPost, getPosts } from "@/lib/queries/posts";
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

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  const [featured, { posts }] = await Promise.all([
    getFeaturedPost(locale),
    getPosts({ locale, perPage: 7 }),
  ]);

  const rest = posts.filter((post) => post.id !== featured?.id).slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="border-b border-border py-14 sm:py-20">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">
          {siteConfig.tagline}
        </p>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
          {t("greeting")}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t("intro")}
        </p>
      </section>

      {featured && (
        <section className="py-10 sm:py-14">
          <PostCard post={featured} locale={locale} featured />
        </section>
      )}

      <section className="pb-16">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
            {t("latest")}
          </h2>
          <Link
            href="/posts"
            className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide text-accent hover:underline"
          >
            {t("allPosts")}
            <ArrowRight className="size-3" aria-hidden />
          </Link>
        </div>

        {rest.length > 0 ? (
          <div>
            {rest.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
          </div>
        ) : !featured ? (
          <p className="py-10 text-sm text-muted">{t("empty")}</p>
        ) : null}
      </section>
    </div>
  );
}
