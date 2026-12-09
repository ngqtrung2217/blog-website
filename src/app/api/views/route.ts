import { NextResponse } from "next/server";
import { incrementView } from "@/lib/queries/posts";
import { viewInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = viewInputSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    await incrementView(parsed.data.postId, parsed.data.locale);
  } catch {
    // View counting is best-effort; never surface errors to the reader.
  }

  return new NextResponse(null, { status: 204 });
}
