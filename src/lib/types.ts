export type Locale = "vi" | "en";

export type PostStatus = "draft" | "published";

export interface Post {
  id: string;
  slug: string;
  title_vi: string | null;
  title_en: string | null;
  excerpt_vi: string | null;
  excerpt_en: string | null;
  content_vi: string | null;
  content_en: string | null;
  cover_image_url: string | null;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PostSummary = Pick<
  Post,
  | "id"
  | "slug"
  | "title_vi"
  | "title_en"
  | "excerpt_vi"
  | "excerpt_en"
  | "cover_image_url"
  | "tags"
  | "published_at"
  | "status"
  | "created_at"
  | "updated_at"
>;

export interface Comment {
  id: string;
  post_id: string;
  parent_id: string | null;
  author_name: string;
  author_avatar_url: string | null;
  body: string;
  is_author: boolean;
  created_at: string;
}

export interface CommentThread extends Comment {
  replies: Comment[];
}

export interface Profile {
  id: string;
  username: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
}

export interface LocalizedPost {
  title: string;
  excerpt: string;
  content: string;
  slug: string;
}

/** Does the post have publishable content for this locale? */
export function hasLocaleContent(
  post: Pick<Post, "title_vi" | "title_en" | "content_vi" | "content_en">,
  locale: Locale,
): boolean {
  return locale === "vi"
    ? Boolean(post.title_vi?.trim() && post.content_vi?.trim())
    : Boolean(post.title_en?.trim() && post.content_en?.trim());
}

export function getLocalizedPost(
  post: PostSummary & Partial<Pick<Post, "content_vi" | "content_en">>,
  locale: Locale,
): LocalizedPost {
  const isVi = locale === "vi";
  return {
    title: (isVi ? post.title_vi : post.title_en) ?? "",
    excerpt: (isVi ? post.excerpt_vi : post.excerpt_en) ?? "",
    content: (isVi ? post.content_vi : post.content_en) ?? "",
    slug: post.slug,
  };
}

export function postPath(post: Pick<Post, "slug">): string {
  return `/posts/${post.slug}`;
}

export function postUrl(post: Pick<Post, "slug">, locale: Locale): string {
  return `/${locale}/posts/${post.slug}`;
}
