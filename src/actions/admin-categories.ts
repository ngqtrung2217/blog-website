"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils/slugify";
import { categoryInputSchema } from "@/lib/validation";
import type { PostgrestError } from "@supabase/supabase-js";

export type CategoryActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

function mapCategoryError(error: PostgrestError): string {
  if (error.code === "23505") return "Slug đã tồn tại. Chọn slug khác nhé.";
  if (error.code === "23503") return "Danh mục cha không tồn tại.";
  if (error.message.includes("category_cycle")) {
    return "Không thể chuyển danh mục vào chính nó hoặc danh mục con của nó.";
  }
  return "Không lưu được danh mục. Thử lại nhé.";
}

function revalidateCategories() {
  for (const locale of ["vi", "en"] as const) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/categories`);
    revalidatePath(`/${locale}/posts`);
  }
  revalidatePath("/admin/categories");
}

export async function saveCategoryAction(
  raw: unknown,
): Promise<CategoryActionResult> {
  await requireAdmin();

  const parsed = categoryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  const input = parsed.data;
  const slug = slugify(input.slug || input.nameVi || input.nameEn);
  if (!slug) {
    return { ok: false, error: "Slug không hợp lệ." };
  }

  const fields = {
    slug,
    name_vi: input.nameVi,
    name_en: input.nameEn,
    description_vi: input.descriptionVi || null,
    description_en: input.descriptionEn || null,
    parent_id: input.parentId ?? null,
    visibility: input.visibility,
    position: input.position,
  };

  const supabase = await createClient();

  if (input.id) {
    const { error } = await supabase
      .from("categories")
      .update(fields)
      .eq("id", input.id);

    if (error) return { ok: false, error: mapCategoryError(error) };

    revalidateCategories();
    return { ok: true, id: input.id };
  }

  const { data, error } = await supabase
    .from("categories")
    .insert(fields)
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error ? mapCategoryError(error) : "Không lưu được danh mục.",
    };
  }

  revalidateCategories();
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteCategoryAction(
  id: string,
): Promise<CategoryActionResult> {
  await requireAdmin();

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);

  if (error) return { ok: false, error: "Không xóa được danh mục." };

  revalidateCategories();
  return { ok: true };
}
