import { NextRequest, NextResponse } from "next/server";
import { getMediaFile } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ folder: string; filename: string }> }
) {
  try {
    const { folder, filename } = await context.params;
    const media = await getMediaFile(folder, filename);

    if (!media) {
      return new NextResponse("Not found", { status: 404 });
    }

    const body = Buffer.from(media.data);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/uploads/[folder]/[filename] error:", err);
    return new NextResponse("Server error", { status: 500 });
  }
}
