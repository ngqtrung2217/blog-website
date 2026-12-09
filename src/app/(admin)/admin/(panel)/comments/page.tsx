import Link from "next/link";
import { AdminCommentReply } from "@/components/admin/admin-comment-reply";
import { CommentModerationActions } from "@/components/admin/comment-moderation-actions";
import { requireAdmin } from "@/lib/auth";
import {
  getCommentsForAdmin,
  type CommentStatus,
} from "@/lib/queries/comments";
import { formatDateTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

export const metadata = {
  title: "Bình luận",
};

const TABS: { value: CommentStatus; label: string }[] = [
  { value: "pending", label: "Chờ duyệt" },
  { value: "approved", label: "Đã duyệt" },
  { value: "spam", label: "Spam" },
];

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  await requireAdmin();

  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const status: CommentStatus =
    raw === "approved" || raw === "spam" ? raw : "pending";

  const comments = await getCommentsForAdmin(status);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Bình luận</h1>
        <p className="mt-1 text-sm text-muted">
          Duyệt, đánh dấu spam hoặc trả lời — reply của admin có badge “Tác
          giả”.
        </p>
      </header>

      <nav className="flex flex-wrap gap-1" aria-label="Lọc bình luận">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/comments?status=${tab.value}`}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors",
              status === tab.value
                ? "bg-accent-soft font-medium text-accent"
                : "text-muted hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted">
          Không có bình luận nào ở mục này.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const postTitle =
              comment.post?.title_vi ||
              comment.post?.title_en ||
              comment.post?.slug ||
              "Bài viết";

            return (
              <article
                key={comment.id}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                  <span className="font-medium text-foreground">
                    {comment.author_name}
                  </span>
                  {comment.is_author && (
                    <span className="rounded-full border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                      Tác giả
                    </span>
                  )}
                  {comment.email && (
                    <span className="font-mono text-[11px]">
                      · {comment.email}
                    </span>
                  )}
                  <span aria-hidden>·</span>
                  <span>{formatDateTime(comment.created_at, "vi")}</span>
                  {comment.parent_id && (
                    <span className="rounded-full border border-border px-1.5 py-0.5 font-mono text-[10px]">
                      reply
                    </span>
                  )}
                  {comment.post && (
                    <>
                      <span aria-hidden>·</span>
                      <Link
                        href={`/vi/posts/${comment.post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-[260px] truncate transition-colors hover:text-accent"
                      >
                        {postTitle} ↗
                      </Link>
                    </>
                  )}
                </header>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {comment.body}
                </p>

                <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                  <CommentModerationActions
                    commentId={comment.id}
                    status={comment.status}
                  />
                </div>

                {!comment.parent_id && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs text-muted transition-colors hover:text-foreground">
                      Trả lời
                    </summary>
                    <AdminCommentReply
                      postId={comment.post_id}
                      parentId={comment.id}
                    />
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
