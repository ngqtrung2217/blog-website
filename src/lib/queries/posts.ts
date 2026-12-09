import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Locale, Post } from "@/lib/types";

export const POSTS_PER_PAGE = 10;

function localeColumns(locale: Locale) {
  return locale === "vi"
    ? ({ title: "title_vi", content: "content_vi" } as const)
    : ({ title: "title_en", content: "content_en" } as const);
}

export async function getPosts(options: {
  locale: Locale;
  page?: number;
  perPage?: number;
  tag?: string;
  categoryIds?: string[];
}): Promise<{ posts: Post[]; total: number; totalPages: number }> {
  const { locale, page = 1, perPage = POSTS_PER_PAGE, tag, categoryIds } =
    options;
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const from = (page - 1) * perPage;

  let query = supabase
    .from("posts")
    .select("*", { count: "exact" })
    .eq("status", "published")
    .eq("visibility", "public")
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "");

  if (tag) query = query.contains("tags", [tag]);
  if (categoryIds && categoryIds.length > 0) {
    query = query.in("category_id", categoryIds);
  }

  query = query
    .order("published_at", { ascending: false, nullsFirst: false })
    .range(from, from + perPage - 1);

  const { data, count, error } = await query;
  if (error) throw error;

  const total = count ?? 0;
  return {
    posts: (data as Post[] | null) ?? [],
    total,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getFeaturedPost(locale: Locale): Promise<Post | null> {
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const base = () =>
    supabase
      .from("posts")
      .select("*")
      .eq("status", "published")
      .eq("visibility", "public")
      .not(title, "is", null)
      .neq(title, "")
      .not(content, "is", null)
      .neq(content, "");

  const { data: withCover } = await base()
    .not("cover_image_url", "is", null)
    .neq("cover_image_url", "")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (withCover) return withCover as Post;

  const { data: latest } = await base()
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  return (latest as Post | null) ?? null;
}

export async function getPostBySlug(
  slug: string,
  locale: Locale,
): Promise<Post | null> {
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "")
    .maybeSingle();

  if (error) throw error;
  return (data as Post | null) ?? null;
}

export async function getRelatedPosts(
  post: Pick<Post, "id" | "tags">,
  locale: Locale,
  limit = 3,
): Promise<Post[]> {
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  let query = supabase
    .from("posts")
    .select("*")
    .eq("status", "published")
    .eq("visibility", "public")
    .neq("id", post.id)
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "");

  if (post.tags.length > 0) {
    query = query.overlaps("tags", post.tags);
  }

  const { data } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  return (data as Post[] | null) ?? [];
}

export async function getAdjacentPosts(
  post: Pick<Post, "id" | "published_at">,
  locale: Locale,
): Promise<{ previous: Post | null; next: Post | null }> {
  if (!post.published_at) return { previous: null, next: null };

  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const base = () =>
    supabase
      .from("posts")
      .select("*")
      .eq("status", "published")
      .eq("visibility", "public")
      .neq("id", post.id)
      .not(title, "is", null)
      .neq(title, "")
      .not(content, "is", null)
      .neq(content, "");

  const [previousResult, nextResult] = await Promise.all([
    base()
      .lt("published_at", post.published_at as string)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle(),
    base()
      .gt("published_at", post.published_at as string)
      .order("published_at", { ascending: true, nullsFirst: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    previous: (previousResult.data as Post | null) ?? null,
    next: (nextResult.data as Post | null) ?? null,
  };
}

export async function getAllPublishedPosts(locale: Locale): Promise<Post[]> {
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const { data } = await supabase
    .from("posts")
    .select("*")
    .eq("status", "published")
    .eq("visibility", "public")
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "")
    .order("published_at", { ascending: false, nullsFirst: false });

  return (data as Post[] | null) ?? [];
}

export async function getTagsWithCounts(
  locale: Locale,
): Promise<{ tag: string; count: number }[]> {
  const supabase = await createClient();
  const { title, content } = localeColumns(locale);

  const { data } = await supabase
    .from("posts")
    .select("tags")
    .eq("status", "published")
    .eq("visibility", "public")
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "");

  const counts = new Map<string, number>();
  for (const row of (data as { tags: string[] }[] | null) ?? []) {
    for (const tag of row.tags ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export async function searchPosts(
  query: string,
  locale: Locale,
): Promise<Post[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_posts", {
    p_query: trimmed,
    p_locale: locale,
  });

  if (error) {
    console.error("search_posts failed", error.message);
    return [];
  }

  return (data as Post[] | null) ?? [];
}

export async function getPostsForSitemap(): Promise<
  Pick<
    Post,
    | "slug"
    | "title_vi"
    | "title_en"
    | "content_vi"
    | "content_en"
    | "published_at"
    | "updated_at"
  >[]
> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select(
      "slug, title_vi, title_en, content_vi, content_en, published_at, updated_at",
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .order("published_at", { ascending: false, nullsFirst: false });

  return (data as Post[] | null) ?? [];
}

export async function incrementView(
  postId: string,
  locale: Locale,
): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("increment_view", {
    p_post_id: postId,
    p_locale: locale,
  });
}

/* ------------------------------- admin only ------------------------------- */

export async function getPostById(id: string): Promise<Post | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  return (data as Post | null) ?? null;
}

export async function getAdminPosts(): Promise<Post[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*")
    .order("updated_at", { ascending: false });

  return (data as Post[] | null) ?? [];
}
