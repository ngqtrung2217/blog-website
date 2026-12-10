import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";
import {
  getCommentsForAdmin,
  type AdminComment,
} from "@/lib/queries/comments";

export type ViewsRange = 7 | 30 | 90 | 365;

export interface DashboardStats {
  published: number;
  drafts: number;
  pendingComments: number;
  viewsInRange: number;
}

export function parseViewsRange(value: string | undefined): ViewsRange {
  if (value === "7") return 7;
  if (value === "90") return 90;
  if (value === "365") return 365;
  return 30;
}

function daysAgoKey(days: number): string {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days),
  );
  return date.toISOString().slice(0, 10);
}

export async function getDashboardStats(
  viewsDays: ViewsRange = 30,
): Promise<DashboardStats> {
  const supabase = await createClient();
  const since = daysAgoKey(viewsDays - 1);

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

  const viewsInRange = ((views.data as { count: number }[] | null) ?? []).reduce(
    (sum, row) => sum + row.count,
    0,
  );

  return {
    published: published.count ?? 0,
    drafts: drafts.count ?? 0,
    pendingComments: pending.count ?? 0,
    viewsInRange,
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

/** Monthly view totals for the last `months` months (oldest -> newest). */
export async function getViewsByMonth(
  months = 12,
): Promise<{ date: string; count: number }[]> {
  const supabase = await createClient();
  const now = new Date();
  const keys: string[] = [];

  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
    );
    keys.push(date.toISOString().slice(0, 7));
  }

  const { data } = await supabase
    .from("post_views")
    .select("view_date, count")
    .gte("view_date", `${keys[0]}-01`);

  const totals = new Map<string, number>();
  for (const row of (data as { view_date: string; count: number }[] | null) ??
    []) {
    const month = String(row.view_date).slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + row.count);
  }

  return keys.map((month) => ({
    date: `${month}-01`,
    count: totals.get(month) ?? 0,
  }));
}

/** Series suitable for the dashboard chart. */
export async function getViewsSeries(
  range: ViewsRange,
): Promise<{ date: string; count: number }[]> {
  return range === 365 ? getViewsByMonth(12) : getViewsByDay(range);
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
