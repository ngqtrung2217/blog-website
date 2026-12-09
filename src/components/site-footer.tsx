import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import type { Locale } from "@/lib/types";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "footer" });
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-mono text-xs text-muted">
          {t("rights", { year })}
        </p>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted">
          <a
            href={`/${locale}/rss.xml`}
            className="transition-colors hover:text-foreground"
          >
            {t("rss")}
          </a>
          {siteConfig.social.github && (
            <a
              href={siteConfig.social.github}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          )}
          <span className="hidden sm:inline">{t("builtWith")}</span>
        </div>
      </div>
    </footer>
  );
}
