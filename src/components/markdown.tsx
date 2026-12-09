import { PostContentEnhancer } from "@/components/post/post-content-enhancer";
import { markdownToHtml } from "@/lib/markdown";

/**
 * Markdown authored by admins only. remark-rehype escapes raw HTML,
 * so the generated string is safe to inject here.
 */
export async function Markdown({ content }: { content: string }) {
  const html = await markdownToHtml(content);

  return (
    <>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      <PostContentEnhancer />
    </>
  );
}
