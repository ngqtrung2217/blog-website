import { CategoryManager } from "@/components/admin/category-manager";
import { requireAdmin } from "@/lib/auth";
import { getCategoryTree } from "@/lib/queries/categories";

export const metadata = {
  title: "Danh mục",
};

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const tree = await getCategoryTree();

  return <CategoryManager categories={tree} />;
}
