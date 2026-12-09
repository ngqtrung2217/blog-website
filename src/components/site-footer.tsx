import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getPublicCategoryTree } from "@/lib/queries/categories";
import { getCategoryName, type Locale } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const [t, tNav, tMeta, categories] = await Promise.all([
    getTranslations({ locale, namespace: "footer" }),
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "meta" }),
    getPublicCategoryTree(),
  ]);

  const year = new Date().getFullYear();
  const hasCategories = categories.length > 0;

  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div
          className={cn(
            "grid gap-10 sm:grid-cols-2",
            hasCategories && "lg:grid-cols-[1.6fr_1fr_1fr]",
          )}
        >
          <div>
            <Link
              href="/"
              className="font-mono text-sm font-semibold tracking-tight"
            >
              <span className="text-accent" aria-hidden>
                &gt;_
              </span>{" "}
              {siteConfig.name}
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              {tMeta("description")}
            </p>
            <div className="mt-4 flex items-center gap-4 font-mono text-xs text-muted">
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
            </div>
          </div>

          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
              {t("pages")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                { href: "/posts", label: tNav("posts") },
                { href: "/categories", label: tNav("categories") },
                { href: "/tags", label: tNav("tags") },
                { href: "/about", label: tNav("about") },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {hasCategories && (
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
                {t("topics")}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {categories.slice(0, 6).map((node) => (
                  <li key={node.id} className="flex items-baseline gap-2">
                    <Link
                      href={`/categories/${node.path.join("/")}`}
                      className="text-muted transition-colors hover:text-accent"
                    >
                      {getCategoryName(node, locale)}
                    </Link>
                    {node.children.length > 0 && (
                      <span className="font-mono text-[10px] text-muted/70">
                        +{node.children.length}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 font-mono text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t("rights", { year })}</p>
          <p>{t("builtWith")}</p>
        </div>
      </div>
    </footer>
  );
}
