"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteR2Object } from "@/lib/r2";
import { registerAttachmentSchema } from "@/lib/validation";

export type AttachmentActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

export async function registerAttachmentAction(
  raw: unknown,
): Promise<AttachmentActionResult> {
  const session = await requireAdmin();

  const parsed = registerAttachmentSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const input = parsed.data;
  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("id")
    .eq("id", input.postId)
    .maybeSingle();

  if (!post) {
    return { ok: false, error: "post_not_found" };
  }

  const { data, error } = await supabase
    .from("attachments")
    .insert({
      post_id: input.postId,
      storage_key: input.storageKey,
      file_name: input.fileName,
      mime_type: input.mimeType,
      size_bytes: input.size,
      created_by: session.user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "save_failed" };
  }

  revalidatePath(`/admin/posts/${input.postId}/edit`);
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteAttachmentAction(
  id: string,
): Promise<AttachmentActionResult> {
  await requireAdmin();

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();

  const { data: attachment } = await supabase
    .from("attachments")
    .select("storage_key, post_id")
    .eq("id", id)
    .maybeSingle();

  if (!attachment) {
    return { ok: false, error: "not_found" };
  }

  const row = attachment as { storage_key: string; post_id: string };

  const { error } = await supabase
    .from("attachments")
    .delete()
    .eq("id", id);

  if (error) {
    return { ok: false, error: "delete_failed" };
  }

  try {
    await deleteR2Object(row.storage_key);
  } catch {
    // The metadata is gone; a leftover object is harmless and can be
    // cleaned up from the R2 dashboard.
  }

  revalidatePath(`/admin/posts/${row.post_id}/edit`);
  return { ok: true };
}
