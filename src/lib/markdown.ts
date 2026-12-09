import "server-only";
import rehypeShiki from "@shikijs/rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { Element, Root } from "hast";

const shikiOptions = {
  themes: { light: "github-light", dark: "github-dark" },
  defaultColor: false,
} as const;

/** External links open in a new tab; images lazy-load. */
function rehypeEnhance() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      const properties = node.properties ?? {};

      if (node.tagName === "a") {
        const href = properties.href;
        if (typeof href === "string" && /^https?:\/\//i.test(href)) {
          properties.target = "_blank";
          properties.rel = ["noopener", "noreferrer"];
        }
      }

      if (node.tagName === "img") {
        properties.loading = "lazy";
        properties.decoding = "async";
      }
    });
  };
}

const baseProcessor = () =>
  unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSlug);

/**
 * Render Markdown (authored by admins) to HTML on the server.
 * Raw HTML embedded in Markdown is escaped by remark-rehype (no rehype-raw).
 * Falls back to unhighlighted code blocks if Shiki fails (e.g. unknown lang).
 */
export async function markdownToHtml(markdown: string): Promise<string> {
  try {
    const result = await baseProcessor()
      .use(rehypeShiki, shikiOptions)
      .use(rehypeEnhance)
      .use(rehypeStringify)
      .process(markdown);
    return String(result);
  } catch {
    const result = await baseProcessor()
      .use(rehypeEnhance)
      .use(rehypeStringify)
      .process(markdown);
    return String(result);
  }
}
