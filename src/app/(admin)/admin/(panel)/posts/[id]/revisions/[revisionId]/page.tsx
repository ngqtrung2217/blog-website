import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { RestoreRevisionButton } from "@/components/admin/restore-revision-button";
import { requireAdmin } from "@/lib/auth";
import { getPostById } from "@/lib/queries/posts";
import { getRevisionById } from "@/lib/queries/revisions";
import { formatDateTime } from "@/lib/utils/date";

export const metadata = {
  title: "Bản lưu",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RevisionPage({
  params,
}: {
  params: Promise<{ id: string; revisionId: string }>;
}) {
  await requireAdmin();

  const { id, revisionId } = await params;
  if (!UUID_PATTERN.test(id) || !UUID_PATTERN.test(revisionId)) notFound();

  const [post, revision] = await Promise.all([
    getPostById(id),
    getRevisionById(id, revisionId),
  ]);

  if (!post || !revision) notFound();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/admin/posts/${id}/edit`}
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Về trang sửa bài
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">
            Bản lưu lúc {formatDateTime(revision.created_at, "vi")}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">
            /{revision.slug} ·{" "}
            {revision.status === "published" ? "Đã đăng" : "Nháp"} ·{" "}
            {revision.visibility === "private" ? "Riêng tư" : "Công khai"}
          </p>
        </div>
        <RestoreRevisionButton postId={id} revisionId={revisionId} />
      </header>

      <div className="space-y-8">
        {(
          [
            { code: "vi", title: revision.title_vi, content: revision.content_vi },
            { code: "en", title: revision.title_en, content: revision.content_en },
          ] as const
        ).map((locale) => (
          <section
            key={locale.code}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {locale.code.toUpperCase()}
            </p>
            <h2 className="mt-2 text-xl font-semibold">
              {locale.title || "(Không có tiêu đề)"}
            </h2>
            <div className="mt-4">
              {locale.content ? (
                <Markdown content={locale.content} />
              ) : (
                <p className="text-sm text-muted">Không có nội dung.</p>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
