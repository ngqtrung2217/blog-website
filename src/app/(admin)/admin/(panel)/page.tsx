import { ArrowRight, FilePlus2, MessageSquare } from "lucide-react";
import Link from "next/link";
import { CommentModerationActions } from "@/components/admin/comment-moderation-actions";
import { StatsCards } from "@/components/admin/stats-cards";
import { ViewsChart } from "@/components/admin/views-chart";
import { requireAdmin } from "@/lib/auth";
import {
  getDashboardStats,
  getRecentPendingComments,
  getRecentPosts,
  getViewsSeries,
  parseViewsRange,
} from "@/lib/queries/stats";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

export const metadata = {
  title: "Tổng quan",
};

function StatusBadge({ status }: { status: "draft" | "published" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        status === "published"
          ? "border-emerald-600/20 bg-emerald-500/10 text-emerald-700"
          : "border-zinc-500/20 bg-zinc-500/10 text-zinc-600",
      )}
    >
      {status === "published" ? "Đã đăng" : "Nháp"}
    </span>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}) {
  // Re-check here too: layouts and pages render concurrently in the App Router.
  await requireAdmin();

  const sp = await searchParams;
  const rawRange = Array.isArray(sp.range) ? sp.range[0] : sp.range;
  const range = parseViewsRange(rawRange);
  const viewsLabel = range === 365 ? "12 tháng" : `${range} ngày`;
  const granularity = range === 365 ? "month" : "day";

  const [stats, views, recentPosts, pendingComments] = await Promise.all([
    getDashboardStats(range),
    getViewsSeries(range),
    getRecentPosts(5),
    getRecentPendingComments(5),
  ]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
          <p className="mt-1 text-sm text-muted">
            Tình hình blog và những việc đang chờ xử lý.
          </p>
        </div>
        <Link
          href="/admin/posts/new"
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
        >
          <FilePlus2 className="size-4" aria-hidden />
          Viết bài mới
        </Link>
      </header>

      <StatsCards stats={stats} viewsLabel={viewsLabel} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-1">
            {[
              { value: 7, label: "7 ngày" },
              { value: 30, label: "30 ngày" },
              { value: 90, label: "90 ngày" },
              { value: 365, label: "12 tháng" },
            ].map((item) => (
              <Link
                key={item.value}
                href={`/admin?range=${item.value}`}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                  range === item.value
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-muted hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <ViewsChart
            data={views}
            periodLabel={viewsLabel}
            granularity={granularity}
          />
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Việc cần làm</h2>
          <div className="mt-3 space-y-2">
            <Link
              href="/admin/comments"
              className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-3 text-sm transition-colors hover:border-accent/40"
            >
              <span className="flex items-center gap-2">
                <MessageSquare
                  className={cn(
                    "size-4",
                    stats.pendingComments > 0 ? "text-accent" : "text-muted",
                  )}
                  aria-hidden
                />
                {stats.pendingComments} comment chờ duyệt
              </span>
              <ArrowRight className="size-4 text-muted" aria-hidden />
            </Link>

            <Link
              href="/admin/posts"
              className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-3 text-sm transition-colors hover:border-accent/40"
            >
              <span>{stats.drafts} bản nháp cần hoàn thiện</span>
              <ArrowRight className="size-4 text-muted" aria-hidden />
            </Link>

            <Link
              href="/vi"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-3 text-sm transition-colors hover:border-accent/40"
            >
              <span>Xem site</span>
              <ArrowRight className="size-4 text-muted" aria-hidden />
            </Link>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Bài viết gần đây</h2>
            <Link
              href="/admin/posts"
              className="text-xs text-muted transition-colors hover:text-accent"
            >
              Tất cả →
            </Link>
          </div>

          <div className="mt-2">
            {recentPosts.length === 0 ? (
              <p className="py-6 text-sm text-muted">
                Chưa có bài viết nào.{" "}
                <Link
                  href="/admin/posts/new"
                  className="text-accent hover:underline"
                >
                  Viết bài đầu tiên
                </Link>
                .
              </p>
            ) : (
              recentPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/admin/posts/${post.id}/edit`}
                      className="line-clamp-1 text-sm font-medium transition-colors hover:text-accent"
                    >
                      {post.title_vi || post.title_en || "Chưa có tiêu đề"}
                    </Link>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                      /{post.slug} · {formatDate(post.updated_at, "vi")}
                    </p>
                  </div>
                  <StatusBadge status={post.status} />
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Comment chờ duyệt</h2>
            <Link
              href="/admin/comments"
              className="text-xs text-muted transition-colors hover:text-accent"
            >
              Duyệt tất cả →
            </Link>
          </div>

          <div className="mt-2">
            {pendingComments.length === 0 ? (
              <p className="py-6 text-sm text-muted">
                Không có comment nào đang chờ duyệt. Sạch sẽ!
              </p>
            ) : (
              pendingComments.map((comment) => (
                <div
                  key={comment.id}
                  className="border-b border-border py-3 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-foreground">
                      {comment.author_name}
                    </span>
                    <span aria-hidden>·</span>
                    <span>{formatDate(comment.created_at, "vi")}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm">{comment.body}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    {comment.post ? (
                      <Link
                        href={`/vi/posts/${comment.post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-[200px] truncate text-[11px] text-muted transition-colors hover:text-accent"
                      >
                        {comment.post.title_vi ||
                          comment.post.title_en ||
                          comment.post.slug}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <CommentModerationActions
                      commentId={comment.id}
                      status={comment.status}
                      compact
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
