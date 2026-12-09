"use server";

import { revalidatePath } from "next/cache";
import { getSession, requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  commentInputSchema,
  moderateCommentSchema,
  replyInputSchema,
} from "@/lib/validation";

export type CommentActionResult =
  | { ok: true; pending: boolean }
  | { ok: false; error: "rate_limited" | "invalid" | "failed" };

export async function submitCommentAction(
  formData: FormData,
): Promise<CommentActionResult> {
  const parsed = commentInputSchema.safeParse({
    postId: formData.get("postId"),
    parentId: formData.get("parentId") || null,
    authorName: formData.get("authorName") ?? "",
    authorEmail: formData.get("authorEmail") ?? "",
    body: formData.get("body") ?? "",
    website: formData.get("website") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const input = parsed.data;

  // Honeypot triggered: pretend success, store nothing.
  if (input.website.trim() !== "") {
    return { ok: true, pending: true };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("submit_comment", {
    p_post_id: input.postId,
    p_parent_id: input.parentId ?? null,
    p_author_name: input.authorName,
    p_author_email: input.authorEmail,
    p_body: input.body,
    p_website: input.website,
  });

  if (error) {
    if (error.message.includes("rate_limited")) {
      return { ok: false, error: "rate_limited" };
    }
    return { ok: false, error: "failed" };
  }

  if (!data) {
    // The RPC returns null for honeypot hits; treat as accepted.
    return { ok: true, pending: true };
  }

  const session = await getSession();
  return { ok: true, pending: !session };
}

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function moderateCommentAction(
  raw: unknown,
): Promise<AdminActionResult> {
  await requireAdmin();

  const parsed = moderateCommentSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/comments");
  return { ok: true };
}

export async function deleteCommentAction(
  id: string,
): Promise<AdminActionResult> {
  await requireAdmin();

  const parsed = moderateCommentSchema.shape.id.safeParse(id);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.from("comments").delete().eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/comments");
  return { ok: true };
}

export async function replyToCommentAction(
  raw: unknown,
): Promise<AdminActionResult> {
  const session = await requireAdmin();

  const parsed = replyInputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({
    post_id: parsed.data.postId,
    parent_id: parsed.data.parentId,
    user_id: session.user.id,
    author_name: session.displayName,
    author_avatar_url: session.avatarUrl,
    body: parsed.data.body,
    is_author: true,
    status: "approved",
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/admin/comments");
  return { ok: true };
}
