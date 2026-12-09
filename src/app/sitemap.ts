import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/site";
import { flattenCategoryTree } from "@/lib/category-tree";
import { getPublicCategoryTree } from "@/lib/queries/categories";
import { getPostsForSitemap } from "@/lib/queries/posts";
import { hasLocaleContent, type Locale, type CategoryNode } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const locales: Locale[] = ["vi", "en"];
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const path of ["", "/posts", "/categories", "/tags", "/about"]) {
      entries.push({
        url: `${base}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === "" ? "daily" : "weekly",
        priority: path === "" ? 1 : 0.7,
      });
    }
  }

  let posts: Awaited<ReturnType<typeof getPostsForSitemap>> = [];
  try {
    posts = await getPostsForSitemap();
  } catch {
    posts = [];
  }

  for (const post of posts) {
    for (const locale of locales) {
      if (!hasLocaleContent(post, locale)) continue;
      entries.push({
        url: `${base}/${locale}/posts/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  }

  let categories: CategoryNode[] = [];
  try {
    categories = await getPublicCategoryTree();
  } catch {
    categories = [];
  }

  for (const category of flattenCategoryTree(categories)) {
    for (const locale of locales) {
      entries.push({
        url: `${base}/${locale}/categories/${category.path.join("/")}`,
        lastModified: new Date(category.updated_at),
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
