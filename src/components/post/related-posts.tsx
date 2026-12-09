import { getTranslations } from "next-intl/server";
import { CategoryBadge } from "@/components/category-badge";
import { CoverImage } from "@/components/cover-image";
import { PostMeta } from "@/components/post-meta";
import { Link } from "@/i18n/navigation";
import {
  getLocalizedPost,
  postPath,
  type CategoryNode,
  type Locale,
  type Post,
} from "@/lib/types";
import { readingTimeMinutes } from "@/lib/utils/reading-time";

export async function RelatedPosts({
  posts,
  locale,
  categories = [],
}: {
  posts: Post[];
  locale: Locale;
  categories?: CategoryNode[];
}) {
  if (posts.length === 0) return null;

  const t = await getTranslations({ locale, namespace: "post" });
  const byId = new Map(categories.map((node) => [node.id, node]));

  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">
        {t("related")}
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {posts.map((post) => {
          const { title } = getLocalizedPost(post, locale);
          const minutes = readingTimeMinutes(
            locale === "vi" ? post.content_vi : post.content_en,
          );
          const category = post.category_id
            ? (byId.get(post.category_id) ?? null)
            : null;

          return (
            <Link
              key={post.id}
              href={postPath(post)}
              className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-accent/40"
            >
              <div className="aspect-[16/9] overflow-hidden">
                <CoverImage
                  src={post.cover_image_url}
                  alt=""
                  tag={post.tags[0]}
                  imageClassName="group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {category ? (
                    <CategoryBadge category={category} locale={locale} />
                  ) : (
                    <span />
                  )}
                  <PostMeta
                    date={post.published_at}
                    minutes={minutes}
                    locale={locale}
                  />
                </div>
                <h3 className="mt-2 line-clamp-2 text-sm font-semibold transition-colors group-hover:text-accent">
                  {title}
                </h3>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
