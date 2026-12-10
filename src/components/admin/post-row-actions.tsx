"use client";

import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deletePostAction,
  setPostStatusAction,
  type AdminActionResult,
} from "@/actions/admin-posts";
import { cn } from "@/lib/utils/cn";

export function PostRowActions({
  id,
  slug,
  status,
}: {
  id: string;
  slug: string;
  status: "draft" | "published";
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
    "inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50";

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(() =>
            setPostStatusAction(
              id,
              status === "published" ? "draft" : "published",
            ),
          )
        }
        className={cn(
          buttonClass,
          status === "published" && "hover:border-amber-500/40 hover:text-amber-700",
          status === "draft" && "hover:border-emerald-500/40 hover:text-emerald-700",
        )}
      >
        {status === "published" ? "Ẩn" : "Đăng"}
      </button>

      <Link href={`/admin/posts/${id}/edit`} className={buttonClass}>
        <Pencil className="size-3" aria-hidden />
        Sửa
      </Link>

      {status === "published" && (
        <Link
          href={`/vi/posts/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass}
        >
          <ExternalLink className="size-3" aria-hidden />
          Xem
        </Link>
      )}

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (
            !window.confirm(
              "Chuyển bài viết vào thùng rác? Bạn có thể khôi phục sau.",
            )
          ) {
            return;
          }
          run(() => deletePostAction(id));
        }}
        className={cn(buttonClass, "hover:border-red-500/40 hover:text-red-700")}
      >
        <Trash2 className="size-3" aria-hidden />
        Thùng rác
      </button>

      {error && <span className="text-[11px] text-red-600">Lỗi</span>}
    </div>
  );
}
