"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreRevisionAction } from "@/actions/admin-posts";

export function RestoreRevisionButton({
  postId,
  revisionId,
}: {
  postId: string;
  revisionId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function run() {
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
        router.push(`/admin/posts/${postId}/edit`);
        router.refresh();
      } else {
        setError(true);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        <RotateCcw className="size-4" aria-hidden />
        {pending ? "Đang khôi phục..." : "Khôi phục bản này"}
      </button>
      {error && (
        <p className="text-[11px] text-red-600">Không khôi phục được.</p>
      )}
    </div>
  );
}
