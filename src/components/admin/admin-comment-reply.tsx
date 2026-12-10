"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { replyToCommentAction } from "@/actions/comments";

export function AdminCommentReply({
  postId,
  parentId,
}: {
  postId: string;
  parentId: string;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setBusy(true);
    setError(false);

    const result = await replyToCommentAction({ postId, parentId, body });
    setBusy(false);

    if (!result.ok) {
      setError(true);
      return;
    }

    setBody("");
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={2}
        maxLength={5000}
        placeholder="Trả lời với tư cách tác giả..."
        className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={busy || !body.trim()}
          className="rounded-md border border-border px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50"
        >
          {busy ? "Đang gửi..." : "Gửi trả lời (badge Chủ blog)"}
        </button>
        {error && <span className="text-[11px] text-red-600">Lỗi</span>}
      </div>
    </div>
  );
}
