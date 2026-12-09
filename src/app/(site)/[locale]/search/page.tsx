import { Search } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/post-card";
import { routing } from "@/i18n/routing";
import { searchPosts } from "@/lib/queries/posts";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "search" });

  return {
    title: t("title"),
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const sp = await searchParams;
  const rawQuery = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const query = (rawQuery ?? "").trim().slice(0, 200);

  const t = await getTranslations("search");
  const results = query ? await searchPosts(query, locale) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {t("title")}
      </h1>

      <form
        action={`/${locale}/search`}
        method="get"
        className="mt-6 flex items-center gap-2"
        role="search"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={200}
            placeholder={t("placeholder")}
            className="w-full rounded-lg border border-border bg-card py-2.5 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-accent"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
        >
          {t("button")}
        </button>
      </form>

      {query ? (
        <div className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-wide text-muted">
            {t("results", { count: results.length, query })}
          </p>

          <div className="mt-2">
            {results.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
            {results.length === 0 && (
              <p className="py-8 text-sm text-muted">
                {t("noResults", { query })}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">{t("hint")}</p>
      )}
    </div>
  );
}
