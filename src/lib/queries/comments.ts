import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Comment, CommentThread } from "@/lib/types";

const COMMENT_COLUMNS =
  "id, post_id, parent_id, author_name, author_avatar_url, body, is_author, created_at";

export async function getApprovedComments(postId: string): Promise<Comment[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("comments")
    .select(COMMENT_COLUMNS)
    .eq("post_id", postId)
    .eq("status", "approved")
    .order("created_at", { ascending: true });

  return (data as Comment[] | null) ?? [];
}

/** Nest one level of replies (replies always point at a root comment). */
export function buildCommentThreads(comments: Comment[]): CommentThread[] {
  const roots: CommentThread[] = [];
  const byId = new Map<string, CommentThread>();

  for (const comment of comments) {
    if (!comment.parent_id) {
      const node: CommentThread = { ...comment, replies: [] };
      roots.push(node);
      byId.set(comment.id, node);
    }
  }

  for (const comment of comments) {
    if (comment.parent_id) {
      const parent = byId.get(comment.parent_id);
      if (parent) parent.replies.push(comment);
    }
  }

  return roots;
}

export type CommentStatus = "pending" | "approved" | "spam";

export interface AdminComment extends Comment {
  status: CommentStatus;
  email: string | null;
  post: { slug: string; title_vi: string | null; title_en: string | null } | null;
}

interface AdminCommentRow extends Comment {
  status: CommentStatus;
  posts:
    | { slug: string; title_vi: string | null; title_en: string | null }
    | { slug: string; title_vi: string | null; title_en: string | null }[]
    | null;
  comment_contacts: { email: string } | { email: string }[] | null;
}

export async function getCommentsForAdmin(
  status: CommentStatus,
  limit = 200,
): Promise<AdminComment[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("comments")
    .select(
      `${COMMENT_COLUMNS}, status, posts(slug, title_vi, title_en), comment_contacts(email)`,
    )
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return ((data as AdminCommentRow[] | null) ?? []).map((row) => {
    const posts = Array.isArray(row.posts) ? (row.posts[0] ?? null) : row.posts;
    const contacts = Array.isArray(row.comment_contacts)
      ? (row.comment_contacts[0] ?? null)
      : row.comment_contacts;

    return {
      id: row.id,
      post_id: row.post_id,
      parent_id: row.parent_id,
      author_name: row.author_name,
      author_avatar_url: row.author_avatar_url,
      body: row.body,
      is_author: row.is_author,
      created_at: row.created_at,
      status: row.status,
      email: contacts?.email ?? null,
      post: posts,
    };
  });
}
