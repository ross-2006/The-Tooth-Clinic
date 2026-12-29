import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDb, resetHeroSlide, updateHeroSlide } from "@/lib/db";
import { saveMediaFile } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const index = Number(formData.get("index"));
    const action = String(formData.get("action") || "update");

    if (!Number.isInteger(index) || index < 0 || index > 3) {
      return NextResponse.json({ error: "Invalid slide index." }, { status: 400 });
    }

    const db = await getDb();

    if (action === "reset") {
      const heroSlides = await resetHeroSlide(index, db);
      return NextResponse.json({ heroSlides });
    }

    const tagRaw = formData.get("tag");
    const captionRaw = formData.get("caption");
    const file = formData.get("file");

    let uploadedUrl: string | undefined;
    if (file && file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/")) {
        return NextResponse.json({ error: "Please upload an image file." }, { status: 400 });
      }
      const ext = file.type === "image/png" ? "png" : "jpg";
      const fileName = `hero-${index + 1}-${Date.now()}-${crypto
        .randomBytes(3)
        .toString("hex")}.${ext}`;
      uploadedUrl = await saveMediaFile({
        folder: "hero",
        fileName,
        mimeType: file.type,
        data: new Uint8Array(await file.arrayBuffer()),
        db,
      });
    }

    const heroSlides = await updateHeroSlide(
      index,
      {
        src: uploadedUrl,
        tag: typeof tagRaw === "string" ? tagRaw.trim().slice(0, 80) : undefined,
        caption: typeof captionRaw === "string" ? captionRaw.trim().slice(0, 180) : undefined,
      },
      db
    );

    return NextResponse.json({ heroSlides });
  } catch (err) {
    console.error("POST /api/admin/hero error:", err);
    return NextResponse.json(
      { error: "Unable to update showcase photo." },
      { status: 500 }
    );
  }
}
