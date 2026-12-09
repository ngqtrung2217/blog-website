import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { isLocale } from "@/i18n/routing";
import { getPostBySlug } from "@/lib/queries/posts";
import { getLocalizedPost } from "@/lib/types";

export const dynamic = "force-dynamic";

const size = { width: 1200, height: 630 };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; slug: string }> },
) {
  const { locale, slug } = await params;

  if (!isLocale(locale)) {
    return new Response("Not found", { status: 404 });
  }

  const post = await getPostBySlug(slug, locale);
  if (!post) {
    return new Response("Not found", { status: 404 });
  }

  const { title } = getLocalizedPost(post, locale);
  const tags = post.tags.slice(0, 3);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#0b0b0c",
          color: "#f4f4f5",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            color: "#818cf8",
            fontSize: 26,
            fontFamily: "monospace",
          }}
        >
          &gt;_ {siteConfig.name}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 55 ? 52 : 64,
            fontWeight: 700,
            lineHeight: 1.2,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            gap: 24,
            color: "#a1a1aa",
            fontSize: 22,
            fontFamily: "monospace",
          }}
        >
          {tags.length > 0
            ? tags.map((tag) => `#${tag}`).join("  ")
            : siteConfig.tagline}
        </div>
      </div>
    ),
    {
      ...size,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    },
  );
}
