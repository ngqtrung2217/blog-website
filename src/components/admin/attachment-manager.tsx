"use client";

import {
  Copy,
  Download,
  FileText,
  ImageIcon,
  Paperclip,
  Plus,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  deleteAttachmentAction,
  registerAttachmentAction,
} from "@/actions/attachments";
import type { Attachment } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

const MAX_SIZE = 200 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImage(mime: string): boolean {
  return /^image\/(jpeg|png|webp|gif|avif)$/i.test(mime);
}

function markdownFor(attachment: Attachment): string {
  const url = `/api/files/${attachment.id}`;
  return isImage(attachment.mime_type)
    ? `![${attachment.file_name}](${url})`
    : `[${attachment.file_name}](${url})`;
}

export function AttachmentManager({
  postId,
  attachments,
  r2Configured,
  onInsertMarkdown,
}: {
  postId: string;
  attachments: Attachment[];
  r2Configured: boolean;
  onInsertMarkdown?: (snippet: string) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function uploadFile(file: File) {
    if (!r2Configured) {
      throw new Error("Chưa cấu hình R2 (xem README).");
    }
    if (file.size > MAX_SIZE) {
      throw new Error("File tối đa 200MB.");
    }

    const contentType = file.type || "application/octet-stream";

    const presignResponse = await fetch("/api/admin/files/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "archive",
        fileName: file.name,
        contentType,
        size: file.size,
      }),
    });

    if (!presignResponse.ok) {
      throw new Error("Không tạo được URL upload (kiểm tra cấu hình R2).");
    }

    const { key, url } = (await presignResponse.json()) as {
      key: string;
      url: string;
    };

    const upload = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });

    if (!upload.ok) {
      throw new Error("Upload R2 thất bại. Kiểm tra CORS bucket private.");
    }

    const registered = await registerAttachmentAction({
      postId,
      storageKey: key,
      fileName: file.name,
      mimeType: contentType,
      size: file.size,
    });

    if (!registered.ok) {
      throw new Error("Không lưu được metadata của file.");
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    setBusy(true);
    setError(null);

    try {
      for (const file of Array.from(files)) {
        await uploadFile(file);
      }
      router.refresh();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Upload lỗi.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(attachment: Attachment) {
    if (
      !window.confirm(
        `Xóa file "${attachment.file_name}"? File trên R2 cũng bị xóa.`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError(null);

    const result = await deleteAttachmentAction(attachment.id);
    setBusy(false);

    if (!result.ok) {
      setError("Không xóa được file.");
      return;
    }

    router.refresh();
  }

  async function copyLink(attachment: Attachment) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/api/files/${attachment.id}`,
      );
      setCopiedId(attachment.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard may be unavailable.
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          void handleFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy || !r2Configured}
        className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50"
      >
        <Paperclip className="size-3.5" aria-hidden />
        {busy ? "Đang tải..." : "Tải file lên"}
      </button>

      {!r2Configured && (
        <p className="mt-1.5 text-[11px] text-amber-700">
          Chưa cấu hình R2 — thêm R2_* vào .env.local.
        </p>
      )}

      {error && (
        <p className="mt-1.5 text-[11px] text-red-600" role="alert">
          {error}
        </p>
      )}

      <ul className="mt-3 space-y-2">
        {attachments.length === 0 && (
          <li className="text-[11px] text-muted">Chưa có file đính kèm.</li>
        )}

        {attachments.map((attachment) => {
          const Icon = isImage(attachment.mime_type) ? ImageIcon : FileText;

          return (
            <li
              key={attachment.id}
              className="rounded-lg border border-border px-2.5 py-2"
            >
              <div className="flex items-start gap-2">
                <Icon
                  className="mt-0.5 size-3.5 shrink-0 text-muted"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    {attachment.file_name}
                  </p>
                  <p className="font-mono text-[10px] text-muted">
                    {formatBytes(attachment.size_bytes)} ·{" "}
                    {attachment.mime_type}
                  </p>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <a
                  href={`/api/files/${attachment.id}`}
                  className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:text-foreground"
                >
                  <Download className="size-3" aria-hidden />
                  Tải
                </a>
                <button
                  type="button"
                  onClick={() => copyLink(attachment)}
                  className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:text-foreground"
                >
                  <Copy className="size-3" aria-hidden />
                  {copiedId === attachment.id ? "Đã copy" : "Copy link"}
                </button>
                {onInsertMarkdown && (
                  <button
                    type="button"
                    onClick={() => onInsertMarkdown(markdownFor(attachment))}
                    className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:text-foreground"
                  >
                    <Plus className="size-3" aria-hidden />
                    Chèn
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(attachment)}
                  disabled={busy}
                  className={cn(
                    "inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:border-red-500/40 hover:text-red-700 disabled:opacity-50",
                  )}
                >
                  <Trash2 className="size-3" aria-hidden />
                  Xóa
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
