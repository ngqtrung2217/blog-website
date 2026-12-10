"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  permanentDeletePostAction,
  restorePostAction,
  type AdminActionResult,
} from "@/actions/admin-posts";
import { cn } from "@/lib/utils/cn";

export function TrashRowActions({
  id,
  title,
}: {
  id: string;
  title: string;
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
        onClick={() => run(() => restorePostAction(id))}
        className={buttonClass}
      >
        <RotateCcw className="size-3" aria-hidden />
        Khôi phục
      </button>

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (
            !window.confirm(
              `Xoá vĩnh viễn "${title}"? Toàn bộ comment, revision và file đính kèm cũng bị xoá, không thể khôi phục.`,
            )
          ) {
            return;
          }
          run(() => permanentDeletePostAction(id));
        }}
        className={cn(buttonClass, "hover:border-red-500/40 hover:text-red-700")}
      >
        <Trash2 className="size-3" aria-hidden />
        Xoá vĩnh viễn
      </button>

      {error && <span className="text-[11px] text-red-600">Lỗi</span>}
    </div>
  );
}
