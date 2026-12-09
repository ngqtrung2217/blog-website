import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Full JSON backup (posts incl. private/drafts, categories, comments, views). */
export async function GET() {
  const session = await getSession();
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const supabase = await createClient();

  const [posts, categories, comments, contacts, views, attachments] =
    await Promise.all([
    supabase.from("posts").select("*").order("created_at", { ascending: true }),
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
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    posts: posts.data ?? [],
    categories: categories.data ?? [],
    comments: comments.data ?? [],
    comment_contacts: contacts.data ?? [],
    post_views: views.data ?? [],
    attachments: attachments.data ?? [],
  };

  const filename = `blog-backup-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
