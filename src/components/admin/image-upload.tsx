"use client";

import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils/cn";

const MAX_SIZE = 15 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

/**
 * Upload a public blog image to the R2 public bucket via an admin-only
 * presigned URL. Returns the public CDN URL to store in the post.
 */
export async function uploadPostImage(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Định dạng ảnh không hỗ trợ (jpg, png, webp, gif, avif).");
  }
  if (file.size > MAX_SIZE) {
    throw new Error("Ảnh tối đa 15MB.");
  }

  const presignResponse = await fetch("/api/admin/files/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scope: "public",
      fileName: file.name,
      contentType: file.type,
      size: file.size,
    }),
  });

  if (!presignResponse.ok) {
    const payload = (await presignResponse.json().catch(() => null)) as {
      error?: string;
    } | null;

    if (payload?.error === "r2_public_not_configured") {
      throw new Error(
        "Chưa cấu hình R2 public bucket (R2_PUBLIC_BUCKET / R2_PUBLIC_BASE_URL).",
      );
    }
    throw new Error("Không tạo được URL upload.");
  }

  const { url, publicUrl } = (await presignResponse.json()) as {
    url: string;
    publicUrl?: string;
  };

  if (!publicUrl) {
    throw new Error("Thiếu public URL cho ảnh.");
  }

  const upload = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });

  if (!upload.ok) {
    throw new Error(
      "Upload R2 thất bại. Kiểm tra CORS của bucket public.",
    );
  }

  return publicUrl;
}

export function ImageUploadButton({
  label,
  onUploaded,
  className,
}: {
  label: string;
  onUploaded: (url: string) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const url = await uploadPostImage(file);
      onUploaded(url);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Upload lỗi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50",
        )}
      >
        <ImagePlus className="size-3.5" aria-hidden />
        {busy ? "Đang tải..." : label}
      </button>
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
