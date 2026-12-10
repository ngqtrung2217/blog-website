"use client";

/* eslint-disable @next/next/no-img-element */

import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { savePostAction } from "@/actions/admin-posts";
import type {
  Attachment,
  CategoryOption,
  Post,
  PostRevision,
  Visibility,
} from "@/lib/types";
import { slugify } from "@/lib/utils/slugify";
import { cn } from "@/lib/utils/cn";
import { AttachmentManager } from "./attachment-manager";
import { ImageUploadButton } from "./image-upload";
import { MarkdownEditor } from "./markdown-editor";
import { RevisionList } from "./revision-list";

type EditorLocale = "vi" | "en";

interface FormState {
  slug: string;
  titleVi: string;
  titleEn: string;
  excerptVi: string;
  excerptEn: string;
  contentVi: string;
  contentEn: string;
  coverImageUrl: string;
  tags: string;
  categoryId: string;
  visibility: Visibility;
  status: "draft" | "published";
}

const fieldClass =
  "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent";
const labelClass = "mb-1.5 block text-xs font-medium text-muted";

export function PostEditor({
  post,
  categories = [],
  attachments = [],
  revisions = [],
  r2Configured = false,
}: {
  post?: Post;
  categories?: CategoryOption[];
  attachments?: Attachment[];
  revisions?: PostRevision[];
  r2Configured?: boolean;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<EditorLocale>("vi");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirtyRef = useRef(false);

  const [form, setForm] = useState<FormState>({
    slug: post?.slug ?? "",
    titleVi: post?.title_vi ?? "",
    titleEn: post?.title_en ?? "",
    excerptVi: post?.excerpt_vi ?? "",
    excerptEn: post?.excerpt_en ?? "",
    contentVi: post?.content_vi ?? "",
    contentEn: post?.content_en ?? "",
    coverImageUrl: post?.cover_image_url ?? "",
    tags: (post?.tags ?? []).join(", "),
    categoryId: post?.category_id ?? "",
    visibility: post?.visibility ?? "private",
    status: post?.status ?? "draft",
  });

  function update(patch: Partial<FormState>) {
    dirtyRef.current = true;
    setForm((previous) => ({ ...previous, ...patch }));
  }

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const isVi = locale === "vi";
  const title = isVi ? form.titleVi : form.titleEn;
  const excerpt = isVi ? form.excerptVi : form.excerptEn;
  const content = isVi ? form.contentVi : form.contentEn;

  const hasVi = Boolean(form.titleVi.trim() && form.contentVi.trim());
  const hasEn = Boolean(form.titleEn.trim() && form.contentEn.trim());

  function appendMarkdown(snippet: string) {
    if (locale === "vi") {
      update({
        contentVi: form.contentVi
          ? `${form.contentVi}\n\n${snippet}`
          : snippet,
      });
    } else {
      update({
        contentEn: form.contentEn
          ? `${form.contentEn}\n\n${snippet}`
          : snippet,
      });
    }
  }

  async function save() {
    setError(null);

    if (!form.titleVi.trim() && !form.titleEn.trim()) {
      setError("Cần ít nhất một tiêu đề (VI hoặc EN).");
      return;
    }

    setSaving(true);

    const result = await savePostAction({
      id: post?.id,
      slug: form.slug.trim(),
      title_vi: form.titleVi,
      title_en: form.titleEn,
      excerpt_vi: form.excerptVi,
      excerpt_en: form.excerptEn,
      content_vi: form.contentVi,
      content_en: form.contentEn,
      cover_image_url: form.coverImageUrl.trim(),
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim().replace(/^#+/, ""))
        .filter(Boolean),
      category_id: form.categoryId || null,
      visibility: form.visibility,
      status: form.status,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    dirtyRef.current = false;
    router.push("/admin/posts");
    router.refresh();
  }

  function localeTab(value: EditorLocale, label: string, filled: boolean) {
    return (
      <button
        type="button"
        onClick={() => setLocale(value)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
          locale === value
            ? "border-accent/50 bg-accent-soft text-accent"
            : "border-border text-muted hover:text-foreground",
        )}
      >
        {label}
        {filled && (
          <span
            className="size-1.5 rounded-full bg-emerald-500"
            title="Đã có nội dung"
          />
        )}
      </button>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {post ? "Sửa bài viết" : "Bài viết mới"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {post
              ? `/${post.slug}`
              : "Soạn nội dung song ngữ, lưu nháp hoặc đăng ngay."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {post?.status === "published" && (
            <a
              href={`/vi/posts/${post.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted transition-colors hover:text-foreground"
            >
              Xem bài ↗
            </a>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            {form.status === "published" ? "Lưu & đăng" : "Lưu nháp"}
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-600/30 bg-red-500/10 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {localeTab("vi", "Tiếng Việt", hasVi)}
            {localeTab("en", "English", hasEn)}
            <span className="ml-auto text-[11px] text-muted">
              Đang soạn: {isVi ? "Tiếng Việt" : "English"}
            </span>
          </div>

          <label className="block">
            <span className={labelClass}>
              Tiêu đề ({isVi ? "VI" : "EN"})
            </span>
            <input
              type="text"
              value={title}
              maxLength={200}
              onChange={(event) =>
                update(
                  isVi
                    ? { titleVi: event.target.value }
                    : { titleEn: event.target.value },
                )
              }
              placeholder={
                isVi ? "Tiêu đề bài viết..." : "Post title..."
              }
              className={cn(fieldClass, "text-base font-medium")}
            />
          </label>

          <label className="block">
            <span className={labelClass}>
              Mô tả ngắn ({isVi ? "VI" : "EN"}) — dùng cho card, SEO, RSS
            </span>
            <textarea
              value={excerpt}
              maxLength={500}
              rows={3}
              onChange={(event) =>
                update(
                  isVi
                    ? { excerptVi: event.target.value }
                    : { excerptEn: event.target.value },
                )
              }
              placeholder={
                isVi
                  ? "Một hai câu tóm tắt bài viết..."
                  : "A sentence or two summarizing the post..."
              }
              className={cn(fieldClass, "resize-y leading-relaxed")}
            />
          </label>

          <div>
            <span className={labelClass}>Nội dung ({isVi ? "VI" : "EN"})</span>
            <MarkdownEditor
              key={locale}
              value={content}
              onChange={(value) =>
                update(
                  isVi ? { contentVi: value } : { contentEn: value },
                )
              }
              placeholder={
                isVi
                  ? "## Bắt đầu viết...\n\nMarkdown được hỗ trợ đầy đủ."
                  : "## Start writing...\n\nMarkdown is fully supported."
              }
            />
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold">Trạng thái</h2>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-border p-1">
              {(["draft", "published"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update({ status: value })}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                    form.status === value
                      ? "bg-foreground text-background"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {value === "draft" ? "Nháp" : "Đã đăng"}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Nháp không hiện trên site. Đăng cần ít nhất một ngôn ngữ có đủ
              tiêu đề và nội dung.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold">Hiển thị</h2>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-border p-1">
              {(["public", "private"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update({ visibility: value })}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                    form.visibility === value
                      ? "bg-foreground text-background"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {value === "public" ? "Công khai" : "Riêng tư"}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Mặc định bài mới là <strong>Riêng tư</strong> (archive). Riêng
              tư: chỉ bạn thấy khi đăng nhập admin; ẩn khỏi danh sách, search,
              RSS, sitemap. Danh mục riêng tư sẽ ẩn toàn bộ bài bên trong.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <label className="block">
              <span className={labelClass}>Danh mục</span>
              <select
                value={form.categoryId}
                onChange={(event) =>
                  update({ categoryId: event.target.value })
                }
                className={fieldClass}
              >
                <option value="">— Chưa phân loại —</option>
                {categories.map((option) => (
                  <option key={option.id} value={option.id}>
                    {`${"— ".repeat(option.depth)}${option.nameVi}`}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-1.5 text-[11px] text-muted">
              Quản lý cây danh mục ở mục “Danh mục”.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <label className="block">
              <span className={labelClass}>Slug</span>
              <input
                type="text"
                value={form.slug}
                maxLength={120}
                onChange={(event) => update({ slug: event.target.value })}
                placeholder="tu-dong-tu-tieu-de"
                className={cn(fieldClass, "font-mono text-xs")}
              />
            </label>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  update({ slug: slugify(form.titleVi || form.titleEn) })
                }
                className="text-[11px] text-accent hover:underline"
              >
                Tạo từ tiêu đề
              </button>
              <span className="truncate font-mono text-[10px] text-muted">
                /vi/posts/{form.slug || "…"}
              </span>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <label className="block">
              <span className={labelClass}>Tags</span>
              <input
                type="text"
                value={form.tags}
                onChange={(event) => update({ tags: event.target.value })}
                placeholder="security, nginx, infra"
                className={cn(fieldClass, "text-xs")}
              />
            </label>
            <p className="mt-1.5 text-[11px] text-muted">
              Phân cách bằng dấu phẩy. Tối đa 12 thẻ.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold">Lịch sử chỉnh sửa</h2>
            <div className="mt-2">
              {post?.id ? (
                <RevisionList postId={post.id} revisions={revisions} />
              ) : (
                <p className="text-[11px] leading-relaxed text-muted">
                  Lưu bài lần đầu để bắt đầu lịch sử.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold">Tệp đính kèm</h2>
            {post?.id ? (
              <div className="mt-2">
                <AttachmentManager
                  postId={post.id}
                  attachments={attachments}
                  r2Configured={r2Configured}
                  onInsertMarkdown={appendMarkdown}
                />
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                Lưu bài trước, sau đó mở lại để tải file đính kèm.
              </p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              File lưu trên Cloudflare R2 (private) — chỉ admin tải được.
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold">Ảnh cover</h2>
            <div className="mt-2">
              <ImageUploadButton
                label="Tải ảnh cover"
                onUploaded={(url) => update({ coverImageUrl: url })}
              />
            </div>

            {form.coverImageUrl ? (
              <div className="mt-3">
                <div className="aspect-[16/9] overflow-hidden rounded-lg border border-border">
                  <img
                    src={form.coverImageUrl}
                    alt="Cover"
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => update({ coverImageUrl: "" })}
                  className="mt-1.5 text-[11px] text-red-600 hover:underline"
                >
                  Xóa ảnh
                </button>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-muted">
                Chưa có ảnh — card sẽ dùng gradient theo tag.
              </p>
            )}

            <label className="mt-3 block">
              <span className={labelClass}>Hoặc dán URL</span>
              <input
                type="url"
                value={form.coverImageUrl}
                onChange={(event) =>
                  update({ coverImageUrl: event.target.value })
                }
                placeholder="https://..."
                className={cn(fieldClass, "font-mono text-[11px]")}
              />
            </label>
          </section>
        </aside>
      </div>
    </div>
  );
}
