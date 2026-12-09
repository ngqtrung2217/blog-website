"use client";

import { Check, ShieldAlert, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteCommentAction,
  moderateCommentAction,
  type AdminActionResult,
} from "@/actions/comments";
import type { CommentStatus } from "@/lib/queries/comments";
import { cn } from "@/lib/utils/cn";

export function CommentModerationActions({
  commentId,
  status,
  compact = false,
}: {
  commentId: string;
  status: CommentStatus;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function run(action: () => Promise<AdminActionResult>) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setError(false);
        router.refresh();
      } else {
        setError(true);
      }
    });
  }

  const buttonClass =
    "inline-flex items-center justify-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status !== "approved" && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(() =>
              moderateCommentAction({ id: commentId, status: "approved" }),
            )
          }
          className={cn(
            buttonClass,
            "hover:border-emerald-500/40 hover:text-emerald-700",
          )}
          title="Duyệt"
        >
          <Check className="size-3" aria-hidden />
          {!compact && "Duyệt"}
        </button>
      )}

      {status !== "spam" && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(() => moderateCommentAction({ id: commentId, status: "spam" }))
          }
          className={buttonClass}
          title="Đánh dấu spam"
        >
          <ShieldAlert className="size-3" aria-hidden />
          {!compact && "Spam"}
        </button>
      )}

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Xóa bình luận này?")) return;
          run(() => deleteCommentAction(commentId));
        }}
        className={cn(buttonClass, "hover:border-red-500/40 hover:text-red-700")}
        title="Xóa"
      >
        <Trash2 className="size-3" aria-hidden />
        {!compact && "Xóa"}
      </button>

      {error && (
        <span className="text-[11px] text-red-600">Lỗi, thử lại.</span>
      )}
    </div>
  );
}
