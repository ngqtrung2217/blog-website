export type Locale = "vi" | "en";

export type PostStatus = "draft" | "published";
export type Visibility = "public" | "private";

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
  category_id: string | null;
  visibility: Visibility;
  status: PostStatus;
  published_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostRevision {
  id: string;
  post_id: string;
  slug: string;
  title_vi: string | null;
  title_en: string | null;
  excerpt_vi: string | null;
  excerpt_en: string | null;
  content_vi: string | null;
  content_en: string | null;
  cover_image_url: string | null;
  tags: string[];
  category_id: string | null;
  visibility: Visibility;
  status: PostStatus;
  created_by: string | null;
  created_at: string;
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
  | "category_id"
  | "visibility"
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

export interface Attachment {
  id: string;
  post_id: string;
  storage_key: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_by: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string | null;
  avatar_url: string | null;
  role: "user" | "admin";
}

export interface Category {
  id: string;
  slug: string;
  name_vi: string;
  name_en: string;
  description_vi: string | null;
  description_en: string | null;
  visibility: Visibility;
  parent_id: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryNode extends Category {
  children: CategoryNode[];
  path: string[];
  depth: number;
  postCount: number;
}

export interface CategoryOption {
  id: string;
  nameVi: string;
  nameEn: string;
  depth: number;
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

export function getCategoryName(
  category: Pick<Category, "name_vi" | "name_en">,
  locale: Locale,
): string {
  return locale === "vi" ? category.name_vi : category.name_en;
}

export function getCategoryDescription(
  category: Pick<Category, "description_vi" | "description_en">,
  locale: Locale,
): string {
  return (locale === "vi" ? category.description_vi : category.description_en) ?? "";
}

export function postPath(post: Pick<Post, "slug">): string {
  return `/posts/${post.slug}`;
}

export function postUrl(post: Pick<Post, "slug">, locale: Locale): string {
  return `/${locale}/posts/${post.slug}`;
}

export function categoryPath(node: Pick<CategoryNode, "path">): string {
  return `/categories/${node.path.join("/")}`;
}
