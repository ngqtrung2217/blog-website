import { PostEditor } from "@/components/admin/post-editor";
import { requireAdmin } from "@/lib/auth";
import { toCategoryOptions } from "@/lib/category-tree";
import { getCategoryTree } from "@/lib/queries/categories";

export const metadata = {
  title: "Bài viết mới",
};

export default async function NewPostPage() {
  await requireAdmin();
  const tree = await getCategoryTree();

  return <PostEditor categories={toCategoryOptions(tree)} />;
}
