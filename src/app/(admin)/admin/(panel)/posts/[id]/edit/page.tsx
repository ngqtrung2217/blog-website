import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/post-editor";
import { requireAdmin } from "@/lib/auth";
import { toCategoryOptions } from "@/lib/category-tree";
import { getAttachmentsForPost } from "@/lib/queries/attachments";
import { getCategoryTree } from "@/lib/queries/categories";
import { getPostById } from "@/lib/queries/posts";
import { isR2Configured } from "@/lib/r2";

export const metadata = {
  title: "Sửa bài viết",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const [post, tree, attachments] = await Promise.all([
    getPostById(id),
    getCategoryTree(),
    getAttachmentsForPost(id),
  ]);
  if (!post) notFound();

  return (
    <PostEditor
      post={post}
      categories={toCategoryOptions(tree)}
      attachments={attachments}
      r2Configured={isR2Configured()}
    />
  );
}
