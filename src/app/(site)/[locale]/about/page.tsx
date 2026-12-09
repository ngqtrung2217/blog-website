import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { siteConfig } from "@/config/site";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "about" });

  return {
    title: t("title"),
    alternates: {
      canonical: `/${locale}/about`,
      languages: { vi: "/vi/about", en: "/en/about" },
    },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const t = await getTranslations("about");

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <Avatar
        src={siteConfig.avatar}
        name={siteConfig.author}
        className="size-16"
      />

      <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
        {t("title")}
      </h1>

      <div className="prose mt-6">
        <p>{t("p1")}</p>
        <p>{t("p2")}</p>
        <p>{t("p3")}</p>
      </div>

      <section className="mt-10 rounded-2xl border border-border bg-card p-6">
        <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
          {t("thisBlog")}
        </h2>
        <p className="mt-2 font-mono text-sm">{t("stack")}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          RSS:{" "}
          <a
            href={`/${locale}/rss.xml`}
            className="text-accent hover:underline"
          >
            /{locale}/rss.xml
          </a>
        </p>
      </section>
    </div>
  );
}
