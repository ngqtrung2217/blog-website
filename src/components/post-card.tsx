import { ArrowUpRight, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CategoryBadge } from "@/components/category-badge";
import { CoverImage } from "@/components/cover-image";
import { TagPill } from "@/components/tag-pill";
import { Link } from "@/i18n/navigation";
import {
  getLocalizedPost,
  postPath,
  type CategoryNode,
  type Locale,
  type Post,
} from "@/lib/types";
import { formatDate } from "@/lib/utils/date";
import { readingTimeMinutes } from "@/lib/utils/reading-time";

export async function PostCard({
  post,
  locale,
  category = null,
  featured = false,
  featuredLabel,
}: {
  post: Post;
  locale: Locale;
  category?: CategoryNode | null;
  featured?: boolean;
  featuredLabel?: string;
}) {
  const t = await getTranslations({ locale, namespace: "post" });
  const { title, excerpt } = getLocalizedPost(post, locale);
  const minutes = readingTimeMinutes(
    locale === "vi" ? post.content_vi : post.content_en,
  );
  const href = postPath(post);
  const published = formatDate(post.published_at, locale);

  if (featured) {
    return (
      <article className="group fade-up overflow-hidden rounded-3xl border border-border bg-card transition-colors hover:border-accent/30">
        <div className="grid lg:grid-cols-[1.1fr_1fr]">
          <Link href={href} className="block overflow-hidden" aria-label={title}>
            <div className="aspect-[16/10] h-full min-h-[260px] overflow-hidden">
              <CoverImage
                src={post.cover_image_url}
                alt={title}
                tag={post.tags[0]}
                priority
                imageClassName="duration-700 group-hover:scale-[1.02]"
              />
            </div>
          </Link>

          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              <Sparkles className="size-3.5" aria-hidden />
              {featuredLabel}
            </p>

            <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              <Link href={href} className="transition-colors hover:text-accent">
                {title}
              </Link>
            </h2>

            {excerpt && (
              <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted sm:text-base">
                {excerpt}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {category && <CategoryBadge category={category} locale={locale} />}
              <time
                className="font-mono text-[11px] uppercase tracking-wide text-muted"
                dateTime={post.published_at ?? undefined}
              >
                {published}
              </time>
              <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
                {t("minRead", { minutes })}
              </span>
            </div>

            <Link
              href={href}
              className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              {t("readMore")}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/40">
      <Link href={href} className="block overflow-hidden" aria-label={title}>
        <div className="aspect-[16/9] overflow-hidden">
          <CoverImage
            src={post.cover_image_url}
            alt=""
            tag={post.tags[0]}
            imageClassName="duration-700 group-hover:scale-[1.03]"
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          {category ? (
            <CategoryBadge category={category} locale={locale} />
          ) : (
            <span />
          )}
          <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
            {t("minRead", { minutes })}
          </span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold leading-snug tracking-tight">
          <Link
            href={href}
            className="transition-colors group-hover:text-accent"
          >
            {title}
          </Link>
        </h3>

        {excerpt && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
            {excerpt}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <time
            className="font-mono text-[11px] text-muted"
            dateTime={post.published_at ?? undefined}
          >
            {published}
          </time>
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 2).map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
