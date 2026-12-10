import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { TrashRowActions } from "@/components/admin/trash-row-actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminPosts } from "@/lib/queries/posts";
import { formatDateTime } from "@/lib/utils/date";

export const metadata = {
  title: "Thùng rác",
};

export default async function TrashPage() {
  await requireAdmin();
  const posts = await getAdminPosts({ trashed: true });

  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/admin/posts"
          className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Danh sách bài viết
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Thùng rác</h1>
        <p className="mt-1 text-sm text-muted">
          Bài trong thùng rác bị ẩn hoàn toàn khỏi public. Khôi phục bất cứ lúc
          nào, hoặc xoá vĩnh viễn.
        </p>
      </header>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <Trash2 className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-4 text-sm text-muted">Thùng rác đang trống.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {post.title_vi || post.title_en || "Chưa có tiêu đề"}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                  /{post.slug} · xoá lúc{" "}
                  {formatDateTime(post.deleted_at ?? post.updated_at, "vi")}
                </p>
              </div>
              <TrashRowActions
                id={post.id}
                title={post.title_vi || post.title_en || post.slug}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
