import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  buildAttachmentKey,
  buildPublicImageKey,
  createUploadUrl,
  getR2Config,
  getR2PublicConfig,
  isBlockedMime,
  isPublicImageMime,
} from "@/lib/r2";
import { presignUploadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_PUBLIC_IMAGE_SIZE = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const parsed = presignUploadSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const { scope, fileName, contentType, size } = parsed.data;

  if (scope === "public") {
    const publicConfig = getR2PublicConfig();
    if (!publicConfig) {
      return NextResponse.json(
        { error: "r2_public_not_configured" },
        { status: 503 },
      );
    }

    if (!isPublicImageMime(contentType)) {
      return NextResponse.json(
        { error: "unsupported_type" },
        { status: 400 },
      );
    }

    if (size > MAX_PUBLIC_IMAGE_SIZE) {
      return NextResponse.json({ error: "too_large" }, { status: 400 });
    }

    const key = buildPublicImageKey(fileName);

    try {
      const url = await createUploadUrl({
        bucket: publicConfig.bucket,
        key,
        contentType,
      });
      return NextResponse.json({
        key,
        url,
        publicUrl: `${publicConfig.baseUrl}/${key}`,
      });
    } catch {
      return NextResponse.json({ error: "presign_failed" }, { status: 500 });
    }
  }

  // Private archive attachments.
  if (!getR2Config()) {
    return NextResponse.json(
      { error: "r2_not_configured" },
      { status: 503 },
    );
  }

  if (isBlockedMime(contentType)) {
    return NextResponse.json({ error: "blocked_type" }, { status: 400 });
  }

  const key = buildAttachmentKey(fileName);

  try {
    const url = await createUploadUrl({ key, contentType });
    return NextResponse.json({ key, url });
  } catch {
    return NextResponse.json({ error: "presign_failed" }, { status: 500 });
  }
}
