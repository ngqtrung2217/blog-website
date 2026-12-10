"use client";

import { Eye, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreRevisionAction } from "@/actions/admin-posts";
import type { PostRevision } from "@/lib/types";
import { formatDateTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

export function RevisionList({
  postId,
  revisions,
}: {
  postId: string;
  revisions: PostRevision[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function restore(revisionId: string) {
    if (
      !window.confirm(
        "Khôi phục bản này? Nội dung hiện tại sẽ được lưu vào lịch sử trước khi ghi đè.",
      )
    ) {
      return;
    }

    startTransition(async () => {
      const result = await restoreRevisionAction(postId, revisionId);
      if (result.ok) {
        setError(false);
        router.refresh();
      } else {
        setError(true);
      }
    });
  }

  if (revisions.length === 0) {
    return (
      <p className="text-[11px] leading-relaxed text-muted">
        Chưa có bản lưu nào. Mỗi lần bấm Lưu, một bản snapshot sẽ được tạo.
      </p>
    );
  }

  const buttonClass =
    "inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50";

  return (
    <div>
      <ul className="space-y-2">
        {revisions.map((revision) => (
          <li
            key={revision.id}
            className="rounded-lg border border-border px-2.5 py-2"
          >
            <Link
              href={`/admin/posts/${postId}/revisions/${revision.id}`}
              className="block font-mono text-[10px] text-muted transition-colors hover:text-accent"
            >
              {formatDateTime(revision.created_at, "vi")}
            </Link>
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-muted">
              <span
                className={cn(
                  "rounded-full border px-1.5 py-0.5",
                  revision.status === "published"
                    ? "border-emerald-600/20 text-emerald-700"
                    : "border-zinc-500/20 text-zinc-600",
                )}
              >
                {revision.status === "published" ? "Đã đăng" : "Nháp"}
              </span>
              <span>
                {revision.visibility === "private" ? "Riêng tư" : "Công khai"}
              </span>
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <Link
                href={`/admin/posts/${postId}/revisions/${revision.id}`}
                className={buttonClass}
              >
                <Eye className="size-3" aria-hidden />
                Xem
              </Link>
              <button
                type="button"
                disabled={pending}
                onClick={() => restore(revision.id)}
                className={buttonClass}
              >
                <RotateCcw className="size-3" aria-hidden />
                Khôi phục
              </button>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p className="mt-2 text-[11px] text-red-600">
          Không khôi phục được bản này.
        </p>
      )}
    </div>
  );
}
