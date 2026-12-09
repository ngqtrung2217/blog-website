import { PostEditor } from "@/components/admin/post-editor";
import { requireAdmin } from "@/lib/auth";

export const metadata = {
  title: "Bài viết mới",
};

export default async function NewPostPage() {
  await requireAdmin();
  return <PostEditor />;
}
