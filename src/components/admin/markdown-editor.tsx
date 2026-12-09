"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils/cn";
import { ImageUploadButton, uploadPostImage } from "./image-upload";

export function MarkdownEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function insertAtCursor(text: string) {
    const element = textareaRef.current;
    if (!element) {
      onChange(`${value}\n${text}\n`);
      return;
    }

    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${text}${value.slice(end)}`;
    onChange(next);

    requestAnimationFrame(() => {
      element.focus();
      const position = start + text.length;
      element.setSelectionRange(position, position);
    });
  }

  async function handlePaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const file = Array.from(event.clipboardData.files).find((item) =>
      item.type.startsWith("image/"),
    );
    if (!file) return;

    event.preventDefault();
    setUploadError(null);
    try {
      const url = await uploadPostImage(file);
      insertAtCursor(`\n![${file.name.replace(/[[\]]/g, "")}](${url})\n`);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Không chèn được ảnh.",
      );
    }
  }

  const tabClass = (active: boolean) =>
    cn(
      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
      active
        ? "bg-foreground text-background"
        : "text-muted hover:text-foreground",
    );

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={tabClass(tab === "write")}
          >
            Viết
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={tabClass(tab === "preview")}
          >
            Xem trước
          </button>
        </div>

        <ImageUploadButton
          label="Chèn ảnh"
          onUploaded={(url) => insertAtCursor(`\n![ảnh](${url})\n`)}
        />
      </div>

      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onPaste={handlePaste}
          rows={20}
          maxLength={200_000}
          placeholder={placeholder}
          spellCheck={false}
          className="w-full resize-y bg-transparent px-4 py-3 font-mono text-sm leading-relaxed outline-none placeholder:text-muted/60"
        />
      ) : (
        <div className="min-h-[360px] px-4 py-3">
          {value.trim() ? (
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {value}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-muted">Chưa có nội dung.</p>
          )}
        </div>
      )}

      {uploadError && (
        <p className="border-t border-border px-3 py-2 text-xs text-red-600">
          {uploadError}
        </p>
      )}

      <p className="border-t border-border px-3 py-2 text-[11px] text-muted">
        Markdown · Hỗ trợ dán ảnh trực tiếp (Ctrl/Cmd + V).
      </p>
    </div>
  );
}
