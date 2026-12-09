import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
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

  const t = await getTranslations("tags");
  const { posts } = await getPosts({ locale, tag, perPage: 100 });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/tags"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {t("backToTags")}
      </Link>

      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
        {t("postsTagged", { tag })}
      </h1>

      <div className="mt-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} locale={locale} />
        ))}
        {posts.length === 0 && (
          <p className="py-10 text-sm text-muted">{t("empty")}</p>
        )}
      </div>
    </div>
  );
}
