import { FilePlus2, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { BackupButton } from "@/components/admin/backup-button";
import { PostRowActions } from "@/components/admin/post-row-actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminPosts } from "@/lib/queries/posts";
import { getViewsPerPost } from "@/lib/queries/stats";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

export const metadata = {
  title: "Bài viết",
};

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    status?: string | string[];
    visibility?: string | string[];
  }>;
}) {
  await requireAdmin();

  const sp = await searchParams;
  const rawQ = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const rawVisibility = Array.isArray(sp.visibility)
    ? sp.visibility[0]
    : sp.visibility;

  const q = rawQ?.trim().slice(0, 200) || undefined;
  const status =
    rawStatus === "draft" || rawStatus === "published"
      ? rawStatus
      : undefined;
  const visibility =
    rawVisibility === "public" || rawVisibility === "private"
      ? rawVisibility
      : undefined;
  const filtered = Boolean(q || status || visibility);

  const [posts, views] = await Promise.all([
    getAdminPosts({ q, status, visibility }),
    getViewsPerPost(30),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bài viết</h1>
          <p className="mt-1 text-sm text-muted">
            {posts.length} bài{filtered ? " (đã lọc)" : ""} · quản lý nội dung
            song ngữ, draft và riêng tư.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BackupButton />
          <Link
            href="/admin/posts/trash"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
          >
            <Trash2 className="size-4" aria-hidden />
            Thùng rác
          </Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/admin/export"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
          >
            Xuất JSON
          </a>
          <Link
            href="/admin/posts/new"
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            <FilePlus2 className="size-4" aria-hidden />
            Viết bài mới
          </Link>
        </div>
      </header>

      <form
        action="/admin/posts"
        method="get"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            maxLength={200}
            placeholder="Tìm theo tiêu đề, slug, nội dung… (cả private/draft)"
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent"
          />
        </div>

        <select
          name="status"
          defaultValue={status ?? ""}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted outline-none focus:border-accent"
        >
          <option value="">Mọi trạng thái</option>
          <option value="published">Đã đăng</option>
          <option value="draft">Nháp</option>
        </select>

        <select
          name="visibility"
          defaultValue={visibility ?? ""}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted outline-none focus:border-accent"
        >
          <option value="">Mọi hiển thị</option>
          <option value="public">Công khai</option>
          <option value="private">Riêng tư</option>
        </select>

        <button
          type="submit"
          className="rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
        >
          Lọc
        </button>

        {filtered && (
          <Link
            href="/admin/posts"
            className="text-xs text-muted transition-colors hover:text-foreground"
          >
            Xóa lọc
          </Link>
        )}
      </form>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted">
            {filtered
              ? "Không có bài nào khớp bộ lọc."
              : "Chưa có bài viết nào. Bắt đầu với bài đầu tiên nhé."}
          </p>
          {!filtered && (
            <Link
              href="/admin/posts/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background"
            >
              <FilePlus2 className="size-4" aria-hidden />
              Viết bài mới
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-background/60">
                <tr className="text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Bài viết</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Tags</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Views · 30d
                  </th>
                  <th className="px-4 py-3 font-medium">Cập nhật</th>
                  <th className="px-4 py-3 text-right font-medium" />
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr
                    key={post.id}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className="max-w-[340px] px-4 py-3">
                      <Link
                        href={`/admin/posts/${post.id}/edit`}
                        className="line-clamp-1 font-medium transition-colors hover:text-accent"
                      >
                        {post.title_vi || post.title_en || "Chưa có tiêu đề"}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                        /{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            post.status === "published"
                              ? "border-emerald-600/20 bg-emerald-500/10 text-emerald-700"
                              : "border-zinc-500/20 bg-zinc-500/10 text-zinc-600",
                          )}
                        >
                          {post.status === "published" ? "Đã đăng" : "Nháp"}
                        </span>
                        {post.visibility === "private" && (
                          <span className="inline-flex items-center rounded-full border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                            Riêng tư
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[180px] flex-wrap gap-1">
                        {post.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {new Intl.NumberFormat("vi-VN").format(
                        views[post.id] ?? 0,
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {formatDate(post.updated_at, "vi")}
                    </td>
                    <td className="px-4 py-3">
                      <PostRowActions
                        id={post.id}
                        slug={post.slug}
                        status={post.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
