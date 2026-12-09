import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/types";

export async function AuthorBox({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: "about" });

  return (
    <aside className="mt-14 flex items-start gap-4 rounded-2xl border border-border bg-card p-5">
      <Avatar
        src={siteConfig.avatar}
        name={siteConfig.author}
        className="size-11"
      />
      <div className="min-w-0">
        <p className="font-semibold">{siteConfig.author}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t("p1")}</p>
        <Link
          href="/about"
          className="mt-2 inline-block font-mono text-xs text-accent hover:underline"
        >
          {t("title")} →
        </Link>
      </div>
    </aside>
  );
}
