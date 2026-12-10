"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteR2Object } from "@/lib/r2";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/slugify";
import { postInputSchema } from "@/lib/validation";
import type { Locale, Post } from "@/lib/types";

export type SavePostResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export type AdminActionResult = { ok: true } | { ok: false; error: string };

type DbClient = Awaited<ReturnType<typeof createClient>>;

interface SnapshotFields {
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
  visibility: string;
  status: string;
}

function revalidatePublic(slug: string) {
  const locales: Locale[] = ["vi", "en"];
  for (const locale of locales) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/posts`);
    revalidatePath(`/${locale}/tags`);
    revalidatePath(`/${locale}/posts/${slug}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
}

function mapDbError(code: string | undefined, message: string): string {
  if (code === "23505") return "Slug đã tồn tại. Chọn slug khác nhé.";
  if (code === "23503") return "Danh mục đã chọn không tồn tại.";
  if (code === "23514" || message.includes("posts_published_has_content")) {
    return "Bài published cần ít nhất một bản có tiêu đề và nội dung.";
  }
  return "Không lưu được. Thử lại nhé.";
}

async function insertRevision(
  supabase: DbClient,
  postId: string,
  snapshot: SnapshotFields,
  userId: string,
) {
  const { error } = await supabase.from("post_revisions").insert({
    post_id: postId,
    slug: snapshot.slug,
    title_vi: snapshot.title_vi,
    title_en: snapshot.title_en,
    excerpt_vi: snapshot.excerpt_vi,
    excerpt_en: snapshot.excerpt_en,
    content_vi: snapshot.content_vi,
    content_en: snapshot.content_en,
    cover_image_url: snapshot.cover_image_url,
    tags: snapshot.tags,
    category_id: snapshot.category_id,
    visibility: snapshot.visibility,
    status: snapshot.status,
    created_by: userId,
  });

  if (error) {
    console.error("Failed to insert post revision:", error.message);
  }
}

function snapshotFromPost(post: Post): SnapshotFields {
  return {
    slug: post.slug,
    title_vi: post.title_vi,
    title_en: post.title_en,
    excerpt_vi: post.excerpt_vi,
    excerpt_en: post.excerpt_en,
    content_vi: post.content_vi,
    content_en: post.content_en,
    cover_image_url: post.cover_image_url,
    tags: post.tags,
    category_id: post.category_id,
    visibility: post.visibility,
    status: post.status,
  };
}

export async function savePostAction(raw: unknown): Promise<SavePostResult> {
  const session = await requireAdmin();

  const parsed = postInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  const input = parsed.data;

  const titleVi = input.title_vi.trim();
  const titleEn = input.title_en.trim();
  const contentVi = input.content_vi.trim();
  const contentEn = input.content_en.trim();

  const hasVi = Boolean(titleVi && contentVi);
  const hasEn = Boolean(titleEn && contentEn);

  if (!hasVi && !hasEn) {
    return {
      ok: false,
      error: "Cần ít nhất một bản (VI hoặc EN) có đầy đủ tiêu đề và nội dung.",
    };
  }

  const slug = slugify(input.slug || titleVi || titleEn);
  if (!slug) {
    return { ok: false, error: "Slug không hợp lệ." };
  }

  const tags = [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))].slice(
    0,
    12,
  );

  const fields: SnapshotFields = {
    slug,
    title_vi: titleVi || null,
    title_en: titleEn || null,
    excerpt_vi: input.excerpt_vi.trim() || null,
    excerpt_en: input.excerpt_en.trim() || null,
    content_vi: contentVi || null,
    content_en: contentEn || null,
    cover_image_url: input.cover_image_url.trim() || null,
    tags,
    category_id: input.category_id ?? null,
    visibility: input.visibility,
    status: input.status,
  };

  const supabase = await createClient();

  if (input.id) {
    const { data: existing } = await supabase
      .from("posts")
      .select("published_at")
      .eq("id", input.id)
      .maybeSingle();

    if (!existing) {
      return { ok: false, error: "Không tìm thấy bài viết." };
    }

    const publishedAt =
      input.status === "published"
        ? ((existing as { published_at: string | null }).published_at ??
          new Date().toISOString())
        : null;

    const { error } = await supabase
      .from("posts")
      .update({ ...fields, published_at: publishedAt })
      .eq("id", input.id);

    if (error) {
      return { ok: false, error: mapDbError(error.code, error.message) };
    }

    await insertRevision(supabase, input.id, fields, session.user.id);

    revalidatePublic(slug);
    revalidatePath(`/admin/posts/${input.id}/edit`);
    return { ok: true, id: input.id };
  }

  const { data: inserted, error } = await supabase
    .from("posts")
    .insert({
      ...fields,
      published_at: input.status === "published" ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: mapDbError(error?.code, error?.message ?? "") };
  }

  const newId = (inserted as { id: string }).id;
  await insertRevision(supabase, newId, fields, session.user.id);

  revalidatePublic(slug);
  return { ok: true, id: newId };
}

/** Soft delete: move to trash. */
export async function deletePostAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();

  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("posts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  if (post) revalidatePublic((post as { slug: string }).slug);
  revalidatePath("/admin/posts/trash");
  return { ok: true };
}

export async function restorePostAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();

  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("posts")
    .update({ deleted_at: null })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  if (post) revalidatePublic((post as { slug: string }).slug);
  revalidatePath("/admin/posts/trash");
  return { ok: true };
}

/** Hard delete: only allowed from the trash. Also cleans R2 attachments. */
export async function permanentDeletePostAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();

  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("slug, deleted_at")
    .eq("id", id)
    .maybeSingle();

  if (!post) return { ok: false, error: "not_found" };

  const row = post as { slug: string; deleted_at: string | null };
  if (!row.deleted_at) {
    return {
      ok: false,
      error: "Chỉ xoá vĩnh viễn bài đang ở trong thùng rác.",
    };
  }

  const { data: files } = await supabase
    .from("attachments")
    .select("storage_key")
    .eq("post_id", id);

  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  for (const file of (files as { storage_key: string }[] | null) ?? []) {
    try {
      await deleteR2Object(file.storage_key);
    } catch {
      // Leftover objects are harmless.
    }
  }

  revalidatePublic(row.slug);
  revalidatePath("/admin/posts/trash");
  return { ok: true };
}

export async function setPostStatusAction(
  id: string,
  status: "draft" | "published",
): Promise<AdminActionResult> {
  const session = await requireAdmin();

  if (status !== "draft" && status !== "published") {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!post) return { ok: false, error: "not_found" };

  const row = post as Post;

  const hasVi = Boolean(row.title_vi?.trim() && row.content_vi?.trim());
  const hasEn = Boolean(row.title_en?.trim() && row.content_en?.trim());

  if (status === "published" && !hasVi && !hasEn) {
    return {
      ok: false,
      error: "Cần ít nhất một bản (VI hoặc EN) có đầy đủ tiêu đề và nội dung.",
    };
  }

  const { error } = await supabase
    .from("posts")
    .update({
      status,
      published_at:
        status === "published"
          ? (row.published_at ?? new Date().toISOString())
          : null,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await insertRevision(
    supabase,
    id,
    { ...snapshotFromPost(row), status },
    session.user.id,
  );

  revalidatePublic(row.slug);
  return { ok: true };
}

export async function restoreRevisionAction(
  postId: string,
  revisionId: string,
): Promise<AdminActionResult> {
  const session = await requireAdmin();

  if (
    !/^[0-9a-f-]{36}$/i.test(postId) ||
    !/^[0-9a-f-]{36}$/i.test(revisionId)
  ) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();

  const [{ data: revision }, { data: current }] = await Promise.all([
    supabase
      .from("post_revisions")
      .select("*")
      .eq("id", revisionId)
      .eq("post_id", postId)
      .maybeSingle(),
    supabase.from("posts").select("*").eq("id", postId).maybeSingle(),
  ]);

  if (!revision || !current) {
    return { ok: false, error: "not_found" };
  }

  const rev = revision as SnapshotFields;
  const post = current as Post;

  // Preserve the current state before overwriting it.
  await insertRevision(supabase, postId, snapshotFromPost(post), session.user.id);

  const { error } = await supabase
    .from("posts")
    .update({
      slug: rev.slug,
      title_vi: rev.title_vi,
      title_en: rev.title_en,
      excerpt_vi: rev.excerpt_vi,
      excerpt_en: rev.excerpt_en,
      content_vi: rev.content_vi,
      content_en: rev.content_en,
      cover_image_url: rev.cover_image_url,
      tags: rev.tags,
      category_id: rev.category_id,
      visibility: rev.visibility,
      status: rev.status,
      published_at:
        rev.status === "published"
          ? (post.published_at ?? new Date().toISOString())
          : null,
    })
    .eq("id", postId);

  if (error) return { ok: false, error: mapDbError(error.code, error.message) };

  revalidatePublic(post.slug);
  revalidatePublic(rev.slug);
  revalidatePath(`/admin/posts/${postId}/edit`);
  revalidatePath(`/admin/posts/${postId}/revisions/${revisionId}`);
  return { ok: true };
}
