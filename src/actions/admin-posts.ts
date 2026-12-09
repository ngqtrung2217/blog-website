"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteR2Object } from "@/lib/r2";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/slugify";
import { postInputSchema } from "@/lib/validation";
import type { Locale } from "@/lib/types";

export type SavePostResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export type AdminActionResult = { ok: true } | { ok: false; error: string };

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

export async function savePostAction(raw: unknown): Promise<SavePostResult> {
  await requireAdmin();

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

  const fields = {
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

    revalidatePublic(slug);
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

  revalidatePublic(slug);
  return { ok: true, id: (inserted as { id: string }).id };
}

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

  const { data: files } = await supabase
    .from("attachments")
    .select("storage_key")
    .eq("post_id", id);

  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  // Best-effort cleanup of R2 objects (DB rows cascade with the post).
  for (const file of (files as { storage_key: string }[] | null) ?? []) {
    try {
      await deleteR2Object(file.storage_key);
    } catch {
      // Leftover objects are harmless and can be cleaned from R2.
    }
  }

  if (post) revalidatePublic((post as { slug: string }).slug);
  return { ok: true };
}

export async function setPostStatusAction(
  id: string,
  status: "draft" | "published",
): Promise<AdminActionResult> {
  await requireAdmin();

  if (status !== "draft" && status !== "published") {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("slug, published_at, title_vi, title_en, content_vi, content_en")
    .eq("id", id)
    .maybeSingle();

  if (!post) return { ok: false, error: "not_found" };

  const row = post as {
    slug: string;
    published_at: string | null;
    title_vi: string | null;
    title_en: string | null;
    content_vi: string | null;
    content_en: string | null;
  };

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

  revalidatePublic(row.slug);
  return { ok: true };
}
