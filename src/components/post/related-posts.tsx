import { getTranslations } from "next-intl/server";
import { CoverImage } from "@/components/cover-image";
import { PostMeta } from "@/components/post-meta";
import { Link } from "@/i18n/navigation";
import {
  getLocalizedPost,
  postPath,
  type Locale,
  type Post,
} from "@/lib/types";
import { readingTimeMinutes } from "@/lib/utils/reading-time";

export async function RelatedPosts({
  posts,
  locale,
}: {
  posts: Post[];
  locale: Locale;
}) {
  if (posts.length === 0) return null;

  const t = await getTranslations({ locale, namespace: "post" });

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

          return (
            <Link
              key={post.id}
              href={postPath(post)}
              className="group overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-accent/40"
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
                <PostMeta
                  date={post.published_at}
                  minutes={minutes}
                  locale={locale}
                />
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
