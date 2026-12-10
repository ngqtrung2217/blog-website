import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { buildBackupPayload } from "@/lib/backup";

export const dynamic = "force-dynamic";

/** Full JSON backup (posts incl. private/drafts/trash, categories, comments, views). */
export async function GET() {
  const session = await getSession();
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const payload = await buildBackupPayload();
  const filename = `blog-backup-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
