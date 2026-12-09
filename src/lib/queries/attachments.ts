import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Attachment } from "@/lib/types";

/** Admin-only (RLS). Attachments are never exposed publicly. */
export async function getAttachmentsForPost(
  postId: string,
): Promise<Attachment[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attachments")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  return (data as Attachment[] | null) ?? [];
}

export async function getAttachmentById(
  id: string,
): Promise<Attachment | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attachments")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  return (data as Attachment | null) ?? null;
}
