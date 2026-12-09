import type { Category, CategoryNode, CategoryOption } from "@/lib/types";

/** Build a nested tree from a flat category list. */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>();

  for (const category of categories) {
    nodes.set(category.id, {
      ...category,
      children: [],
      path: [],
      depth: 0,
      postCount: 0,
    });
  }

  const roots: CategoryNode[] = [];

  for (const node of nodes.values()) {
    if (node.parent_id && nodes.has(node.parent_id)) {
      nodes.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const bySiblingOrder = (a: CategoryNode, b: CategoryNode) =>
    a.position - b.position || a.name_vi.localeCompare(b.name_vi);

  function assignPaths(node: CategoryNode, parentPath: string[]) {
    node.path = [...parentPath, node.slug];
    node.depth = parentPath.length;
    node.children.sort(bySiblingOrder);
    for (const child of node.children) assignPaths(child, node.path);
  }

  roots.sort(bySiblingOrder);
  for (const root of roots) assignPaths(root, []);

  return roots;
}

export function flattenCategoryTree(nodes: CategoryNode[]): CategoryNode[] {
  const result: CategoryNode[] = [];
  for (const node of nodes) {
    result.push(node);
    result.push(...flattenCategoryTree(node.children));
  }
  return result;
}

/** Remove private categories and everything nested inside them. */
export function prunePrivateCategories(nodes: CategoryNode[]): CategoryNode[] {
  const result: CategoryNode[] = [];

  for (const node of nodes) {
    if (node.visibility !== "public") continue;
    result.push({
      ...node,
      children: prunePrivateCategories(node.children),
    });
  }

  return result;
}

/** Is this category effectively public (itself + all ancestors)? */
export function isCategoryEffectivelyPublic(
  node: CategoryNode,
  byId: Map<string, CategoryNode>,
): boolean {
  let current: CategoryNode | undefined = node;

  while (current) {
    if (current.visibility !== "public") return false;
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }

  return true;
}

export function findCategoryByPath(
  tree: CategoryNode[],
  segments: string[],
): CategoryNode | null {
  let list = tree;
  let current: CategoryNode | null = null;

  for (const segment of segments) {
    current = list.find((node) => node.slug === segment) ?? null;
    if (!current) return null;
    list = current.children;
  }

  return current;
}

/** Ancestors including the node itself, from root to the node. */
export function getCategoryBreadcrumb(
  tree: CategoryNode[],
  node: CategoryNode,
): CategoryNode[] {
  const result: CategoryNode[] = [];
  let list = tree;

  for (const segment of node.path) {
    const found = list.find((entry) => entry.slug === segment);
    if (!found) break;
    result.push(found);
    list = found.children;
  }

  return result;
}

/** IDs of the category and every descendant (for subtree post listings). */
export function collectCategoryIds(node: CategoryNode): string[] {
  return [node.id, ...node.children.flatMap((child) => collectCategoryIds(child))];
}

export function toCategoryOptions(nodes: CategoryNode[]): CategoryOption[] {
  return flattenCategoryTree(nodes).map((node) => ({
    id: node.id,
    nameVi: node.name_vi,
    nameEn: node.name_en,
    depth: node.depth,
  }));
}
