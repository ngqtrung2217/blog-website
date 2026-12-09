import GithubSlugger from "github-slugger";
import { toString } from "mdast-util-to-string";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

export interface TocItem {
  id: string;
  text: string;
  depth: number;
}

/**
 * Extract h2/h3 headings from Markdown and generate the same ids that
 * rehype-slug produces (github-slugger).
 */
export function extractToc(markdown: string): TocItem[] {
  if (!markdown?.trim()) return [];

  const tree = unified().use(remarkParse).parse(markdown);
  const slugger = new GithubSlugger();
  const items: TocItem[] = [];

  visit(tree, "heading", (node) => {
    const text = toString(node).trim();
    if (!text) return;
    // Slug every heading so ids stay in sync with rehype-slug.
    const id = slugger.slug(text);
    if (node.depth === 2 || node.depth === 3) {
      items.push({ id, text, depth: node.depth });
    }
  });

  return items;
}
