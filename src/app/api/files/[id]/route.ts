import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAttachmentById } from "@/lib/queries/attachments";
import {
  createDownloadUrl,
  isInlineImage,
  isR2Configured,
} from "@/lib/r2";

export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  // Do not reveal whether an attachment exists to non-admins.
  const session = await getSession();
  if (!session?.isAdmin) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (!UUID_PATTERN.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (!isR2Configured()) {
    return new NextResponse("Storage is not configured", { status: 503 });
  }

  const attachment = await getAttachmentById(id);
  if (!attachment) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const url = await createDownloadUrl({
      key: attachment.storage_key,
      fileName: attachment.file_name,
      mimeType: attachment.mime_type,
      inline: isInlineImage(attachment.mime_type),
    });

    const response = NextResponse.redirect(url, 302);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  } catch {
    return new NextResponse("Storage error", { status: 500 });
  }
}
