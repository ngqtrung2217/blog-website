import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  buildCategoryTree,
  prunePrivateCategories,
} from "@/lib/category-tree";
import type { Category, CategoryNode, Locale } from "@/lib/types";

/** Categories are public and small — cache per request. */
export const getAllCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("position")
    .order("name_vi");

  if (error) throw error;
  return (data as Category[] | null) ?? [];
});

export const getCategoryTree = cache(async (): Promise<CategoryNode[]> => {
  return buildCategoryTree(await getAllCategories());
});

/** Public-only tree (drops private categories and their subtrees). */
export const getPublicCategoryTree = cache(async (): Promise<CategoryNode[]> => {
  return prunePrivateCategories(await getCategoryTree());
});

/** Public tree with post counts (post itself + descendants) for a locale. */
export async function getCategoryTreeWithCounts(
  locale: Locale,
): Promise<CategoryNode[]> {
  const tree = prunePrivateCategories(buildCategoryTree(await getAllCategories()));
  const supabase = await createClient();

  const title = locale === "vi" ? "title_vi" : "title_en";
  const content = locale === "vi" ? "content_vi" : "content_en";

  const { data } = await supabase
    .from("posts")
    .select("category_id")
    .eq("status", "published")
    .eq("visibility", "public")
    .is("deleted_at", null)
    .not(title, "is", null)
    .neq(title, "")
    .not(content, "is", null)
    .neq(content, "");

  const directCounts = new Map<string, number>();
  for (const row of (data as { category_id: string | null }[] | null) ?? []) {
    if (!row.category_id) continue;
    directCounts.set(
      row.category_id,
      (directCounts.get(row.category_id) ?? 0) + 1,
    );
  }

  function addSubtreeCounts(node: CategoryNode): number {
    let total = directCounts.get(node.id) ?? 0;
    for (const child of node.children) {
      total += addSubtreeCounts(child);
    }
    node.postCount = total;
    return total;
  }

  tree.forEach(addSubtreeCounts);
  return tree;
}
