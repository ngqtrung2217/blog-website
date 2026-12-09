import { Link } from "@/i18n/navigation";
import { getLocalizedPost, postPath, type Locale, type Post } from "@/lib/types";
import { readingTimeMinutes } from "@/lib/utils/reading-time";
import { cn } from "@/lib/utils/cn";
import { CoverImage } from "./cover-image";
import { PostMeta } from "./post-meta";
import { TagPill } from "./tag-pill";

export async function PostCard({
  post,
  locale,
  featured = false,
}: {
  post: Post;
  locale: Locale;
  featured?: boolean;
}) {
  const { title, excerpt } = getLocalizedPost(post, locale);
  const minutes = readingTimeMinutes(
    locale === "vi" ? post.content_vi : post.content_en,
  );
  const href = postPath(post);

  if (featured) {
    return (
      <article className="group fade-up">
        <Link
          href={href}
          className="block overflow-hidden rounded-2xl border border-border bg-card"
        >
          <div className="aspect-[21/9] overflow-hidden">
            <CoverImage
              src={post.cover_image_url}
              alt={title}
              tag={post.tags[0]}
              priority
              className="transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </div>
        </Link>
        <div className="mt-5 max-w-3xl">
          <PostMeta date={post.published_at} minutes={minutes} locale={locale} />
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Link
              href={href}
              className="transition-colors hover:text-accent"
            >
              {title}
            </Link>
          </h2>
          {excerpt && (
            <p className="mt-2 line-clamp-2 text-[15px] text-muted">
              {excerpt}
            </p>
          )}
          {post.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {post.tags.slice(0, 4).map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group grid gap-5 border-b border-border py-7 last:border-b-0 sm:grid-cols-[190px_minmax(0,1fr)] sm:items-start",
      )}
    >
      <Link
        href={href}
        className="block overflow-hidden rounded-xl border border-border"
        tabIndex={-1}
        aria-hidden
      >
        <div className="aspect-[16/10] overflow-hidden">
          <CoverImage
            src={post.cover_image_url}
            alt=""
            tag={post.tags[0]}
            imageClassName="group-hover:scale-[1.04]"
          />
        </div>
      </Link>

      <div className="min-w-0">
        <PostMeta date={post.published_at} minutes={minutes} locale={locale} />
        <h3 className="mt-2 text-xl font-semibold tracking-tight">
          <Link href={href} className="transition-colors hover:text-accent">
            {title}
          </Link>
        </h3>
        {excerpt && (
          <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-muted">
            {excerpt}
          </p>
        )}
        {post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => (
              <TagPill key={tag} tag={tag} />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
