"use client";

import { Folder, FolderPlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/actions/admin-categories";
import { flattenCategoryTree } from "@/lib/category-tree";
import type { CategoryNode, Visibility } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

interface FormState {
  id?: string;
  parentId: string | null;
  nameVi: string;
  nameEn: string;
  slug: string;
  descriptionVi: string;
  descriptionEn: string;
  visibility: Visibility;
  position: number;
}

function emptyForm(parentId: string | null): FormState {
  return {
    parentId,
    nameVi: "",
    nameEn: "",
    slug: "",
    descriptionVi: "",
    descriptionEn: "",
    visibility: "public",
    position: 0,
  };
}

const fieldClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent";
const labelClass = "mb-1.5 block text-xs font-medium text-muted";
const buttonClass =
  "inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-foreground disabled:opacity-50";

export function CategoryManager({ categories }: { categories: CategoryNode[] }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const flat = flattenCategoryTree(categories);

  function openCreate(parentId: string | null) {
    setError(null);
    setForm(emptyForm(parentId));
  }

  function openEdit(node: CategoryNode) {
    setError(null);
    setForm({
      id: node.id,
      parentId: node.parent_id,
      nameVi: node.name_vi,
      nameEn: node.name_en,
      slug: node.slug,
      descriptionVi: node.description_vi ?? "",
      descriptionEn: node.description_en ?? "",
      visibility: node.visibility,
      position: node.position,
    });
  }

  function close() {
    setForm(null);
    setError(null);
  }

  function update(patch: Partial<FormState>) {
    setForm((previous) => (previous ? { ...previous, ...patch } : previous));
  }

  function submit() {
    if (!form) return;

    startTransition(async () => {
      const result = await saveCategoryAction({
        id: form.id,
        parentId: form.parentId,
        nameVi: form.nameVi,
        nameEn: form.nameEn,
        slug: form.slug,
        descriptionVi: form.descriptionVi,
        descriptionEn: form.descriptionEn,
        visibility: form.visibility,
        position: Number.isFinite(form.position) ? form.position : 0,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      close();
      router.refresh();
    });
  }

  function remove(node: CategoryNode) {
    const message =
      node.children.length > 0
        ? `Xóa "${node.name_vi}" và toàn bộ danh mục con? Bài viết sẽ chuyển về "Chưa phân loại".`
        : `Xóa "${node.name_vi}"? Bài viết trong danh mục sẽ chuyển về "Chưa phân loại".`;

    if (!window.confirm(message)) return;

    startTransition(async () => {
      const result = await deleteCategoryAction(node.id);
      if (!result.ok) {
        setError("Không xóa được danh mục.");
        return;
      }
      router.refresh();
    });
  }

  const excluded = new Set<string>();
  if (form?.id) {
    const current = flat.find((node) => node.id === form.id);
    if (current) {
      for (const node of flattenCategoryTree([current])) {
        excluded.add(node.id);
      }
    }
  }
  const parentOptions = flat.filter((node) => !excluded.has(node.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Danh mục</h1>
          <p className="mt-1 text-sm text-muted">
            Cây danh mục lồng nhau như thư mục. Mỗi bài thuộc tối đa một danh
            mục.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate(null)}
          className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
        >
          <FolderPlus className="size-4" aria-hidden />
          Thêm danh mục gốc
        </button>
      </div>

      {form && (
        <section className="rounded-2xl border border-accent/30 bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {form.id ? "Sửa danh mục" : "Danh mục mới"}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Đóng"
              className="rounded-md p-1 text-muted hover:bg-accent-soft hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label>
              <span className={labelClass}>Tên (VI)</span>
              <input
                type="text"
                value={form.nameVi}
                maxLength={80}
                onChange={(event) => update({ nameVi: event.target.value })}
                className={fieldClass}
              />
            </label>

            <label>
              <span className={labelClass}>Tên (EN)</span>
              <input
                type="text"
                value={form.nameEn}
                maxLength={80}
                onChange={(event) => update({ nameEn: event.target.value })}
                className={fieldClass}
              />
            </label>

            <label>
              <span className={labelClass}>Slug (để trống = tự tạo)</span>
              <input
                type="text"
                value={form.slug}
                maxLength={120}
                onChange={(event) => update({ slug: event.target.value })}
                placeholder="tu-dong-tu-ten"
                className={cn(fieldClass, "font-mono text-xs")}
              />
            </label>

            <label>
              <span className={labelClass}>Danh mục cha</span>
              <select
                value={form.parentId ?? ""}
                onChange={(event) =>
                  update({ parentId: event.target.value || null })
                }
                className={fieldClass}
              >
                <option value="">— Danh mục gốc —</option>
                {parentOptions.map((node) => (
                  <option key={node.id} value={node.id}>
                    {`${"— ".repeat(node.depth)}${node.name_vi}`}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Hiển thị</span>
              <select
                value={form.visibility}
                onChange={(event) =>
                  update({ visibility: event.target.value as Visibility })
                }
                className={fieldClass}
              >
                <option value="public">Công khai</option>
                <option value="private">Riêng tư</option>
              </select>
            </label>

            <label>
              <span className={labelClass}>Thứ tự</span>
              <input
                type="number"
                min={0}
                max={999}
                value={form.position}
                onChange={(event) =>
                  update({ position: Number(event.target.value) })
                }
                className={fieldClass}
              />
            </label>

            <p className="text-[11px] leading-relaxed text-muted sm:col-span-2">
              Danh mục riêng tư sẽ ẩn toàn bộ cây con và mọi bài viết bên trong
              khỏi site công khai (kể cả bài đang công khai). Admin vẫn quản lý
              được ở đây.
            </p>

            <label className="sm:col-span-2">
              <span className={labelClass}>Mô tả (VI)</span>
              <textarea
                value={form.descriptionVi}
                maxLength={500}
                rows={2}
                onChange={(event) =>
                  update({ descriptionVi: event.target.value })
                }
                className={cn(fieldClass, "resize-y")}
              />
            </label>

            <label className="sm:col-span-2">
              <span className={labelClass}>Mô tả (EN)</span>
              <textarea
                value={form.descriptionEn}
                maxLength={500}
                rows={2}
                onChange={(event) =>
                  update({ descriptionEn: event.target.value })
                }
                className={cn(fieldClass, "resize-y")}
              />
            </label>
          </div>

          {error && (
            <p className="mt-3 text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={
                pending ||
                !form.nameVi.trim() ||
                !form.nameEn.trim()
              }
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              {pending ? "Đang lưu..." : "Lưu danh mục"}
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-border px-3.5 py-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              Hủy
            </button>
          </div>
        </section>
      )}

      {flat.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted">
          Chưa có danh mục nào. Tạo danh mục đầu tiên để bắt đầu tổ chức bài
          viết.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {flat.map((node) => (
            <div
              key={node.id}
              style={{ paddingLeft: 16 + node.depth * 22 }}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 pr-4 last:border-b-0"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Folder className="size-4 shrink-0 text-muted" aria-hidden />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 truncate text-sm font-medium">
                    <span>
                      {node.name_vi}{" "}
                      <span className="font-normal text-muted">
                        · {node.name_en}
                      </span>
                    </span>
                    {node.visibility === "private" && (
                      <span className="rounded-full border border-amber-600/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-normal text-amber-700">
                        Riêng tư
                      </span>
                    )}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted">
                    /{node.path.join("/")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openCreate(node.id)}
                  className={buttonClass}
                >
                  <Plus className="size-3" aria-hidden />
                  Thêm con
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(node)}
                  className={buttonClass}
                >
                  <Pencil className="size-3" aria-hidden />
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => remove(node)}
                  className={cn(
                    buttonClass,
                    "hover:border-red-500/40 hover:text-red-700",
                  )}
                >
                  <Trash2 className="size-3" aria-hidden />
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
