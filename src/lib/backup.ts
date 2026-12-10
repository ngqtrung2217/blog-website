import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Full archive snapshot (includes private, drafts and trash). */
export async function buildBackupPayload() {
  const supabase = await createClient();

  const [posts, categories, comments, contacts, views, attachments, revisions] =
    await Promise.all([
      supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase
        .from("categories")
        .select("*")
        .order("position", { ascending: true }),
      supabase
        .from("comments")
        .select(
          "id, post_id, parent_id, author_name, author_avatar_url, body, is_author, status, created_at",
        )
        .order("created_at", { ascending: true }),
      supabase
        .from("comment_contacts")
        .select("comment_id, email, created_at"),
      supabase
        .from("post_views")
        .select("post_id, view_date, locale, count"),
      supabase.from("attachments").select("*"),
      supabase
        .from("post_revisions")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);

  return {
    exported_at: new Date().toISOString(),
    posts: posts.data ?? [],
    categories: categories.data ?? [],
    comments: comments.data ?? [],
    comment_contacts: contacts.data ?? [],
    post_views: views.data ?? [],
    attachments: attachments.data ?? [],
    post_revisions: revisions.data ?? [],
  };
}
