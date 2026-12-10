import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";
import {
  getCommentsForAdmin,
  type AdminComment,
} from "@/lib/queries/comments";

export interface DashboardStats {
  published: number;
  drafts: number;
  pendingComments: number;
  views30d: number;
}

function daysAgoKey(days: number): string {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days),
  );
  return date.toISOString().slice(0, 10);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const since = daysAgoKey(29);

  const [published, drafts, pending, views] = await Promise.all([
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .is("deleted_at", null),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "draft")
      .is("deleted_at", null),
    supabase
      .from("comments")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("post_views").select("count").gte("view_date", since),
  ]);

  const views30d = ((views.data as { count: number }[] | null) ?? []).reduce(
    (sum, row) => sum + row.count,
    0,
  );

  return {
    published: published.count ?? 0,
    drafts: drafts.count ?? 0,
    pendingComments: pending.count ?? 0,
    views30d,
  };
}

/** Daily view totals for the last `days` days (oldest -> newest), zero-filled. */
export async function getViewsByDay(
  days = 14,
): Promise<{ date: string; count: number }[]> {
  const supabase = await createClient();
  const keys: string[] = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(daysAgoKey(i));
  }

  const { data } = await supabase
    .from("post_views")
    .select("view_date, count")
    .gte("view_date", keys[0]);

  const totals = new Map<string, number>();
  for (const row of (data as { view_date: string; count: number }[] | null) ??
    []) {
    totals.set(row.view_date, (totals.get(row.view_date) ?? 0) + row.count);
  }

  return keys.map((date) => ({ date, count: totals.get(date) ?? 0 }));
}

/** Total views per post for the last `days` days. */
export async function getViewsPerPost(
  days = 30,
): Promise<Record<string, number>> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("post_views")
    .select("post_id, count")
    .gte("view_date", daysAgoKey(days - 1));

  const totals: Record<string, number> = {};
  for (const row of (data as { post_id: string; count: number }[] | null) ??
    []) {
    totals[row.post_id] = (totals[row.post_id] ?? 0) + row.count;
  }

  return totals;
}

export async function getRecentPosts(limit = 5): Promise<Post[]> {
  const supabase = await createClient();

  const { data } = await supabase
    .from("posts")
    .select("*")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(limit);

  return (data as Post[] | null) ?? [];
}

export async function getRecentPendingComments(
  limit = 5,
): Promise<AdminComment[]> {
  return getCommentsForAdmin("pending", limit);
}
