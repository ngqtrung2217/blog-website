import { ArrowUpRight, Rss } from "lucide-react";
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
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside>
          <div className="lg:sticky lg:top-24">
            <div className="rounded-3xl border border-border bg-card p-6 text-center lg:text-left">
              <Avatar
                src={siteConfig.avatar}
                name={siteConfig.author}
                className="mx-auto size-20 lg:mx-0"
              />
              <h2 className="mt-4 text-lg font-semibold">{siteConfig.author}</h2>
              <p className="font-mono text-[11px] uppercase tracking-wide text-muted">
                {siteConfig.tagline}
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <a
                  href={`/${locale}/rss.xml`}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                >
                  <Rss className="size-4" aria-hidden />
                  RSS
                </a>
                {siteConfig.social.github && (
                  <a
                    href={siteConfig.social.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                  >
                    GitHub
                    <ArrowUpRight className="size-4" aria-hidden />
                  </a>
                )}
              </div>
            </div>
          </div>
        </aside>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
            {t("title")}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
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

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ["Content", "Postgres · Supabase"],
                ["Auth", "GitHub OAuth · RLS"],
                ["Comments", "GitHub + anonymous moderation"],
                ["Deploy", "Vercel"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-border px-4 py-3"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wide text-muted">
                    {label}
                  </p>
                  <p className="mt-1 text-sm">{value}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
