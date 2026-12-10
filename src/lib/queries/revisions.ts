import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PostRevision } from "@/lib/types";

export async function getRevisionsForPost(
  postId: string,
  limit = 30,
): Promise<PostRevision[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("post_revisions")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data as PostRevision[] | null) ?? [];
}

export async function getRevisionById(
  postId: string,
  revisionId: string,
): Promise<PostRevision | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("post_revisions")
    .select("*")
    .eq("id", revisionId)
    .eq("post_id", postId)
    .maybeSingle();

  return (data as PostRevision | null) ?? null;
}
