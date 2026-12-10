"use client";

import { CloudUpload } from "lucide-react";
import { useState, useTransition } from "react";
import { backupToR2Action } from "@/actions/backup";

export function BackupButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<
    { ok: true; key: string } | { ok: false } | null
  >(null);

  function run() {
    startTransition(async () => {
      const response = await backupToR2Action();
      setResult(response.ok ? { ok: true, key: response.key } : { ok: false });
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50"
      >
        <CloudUpload className="size-4" aria-hidden />
        {pending ? "Đang backup..." : "Backup → R2"}
      </button>
      {result && (
        <p
          className={
            result.ok
              ? "max-w-[260px] truncate text-[10px] text-muted"
              : "text-[10px] text-red-600"
          }
          title={result.ok ? result.key : undefined}
        >
          {result.ok ? `Đã lưu: ${result.key}` : "Backup lỗi (kiểm tra R2)."}
        </p>
      )}
    </div>
  );
}
