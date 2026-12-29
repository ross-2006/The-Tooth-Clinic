import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDb, updateClinicConfig } from "@/lib/db";
import { saveMediaFile } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const provider = String(formData.get("provider") || "");
    const action = String(formData.get("action") || "upload");

    if (provider !== "gcash" && provider !== "bdo") {
      return NextResponse.json({ error: "Invalid payment provider." }, { status: 400 });
    }

    const db = await getDb();

    if (action === "remove") {
      const config = await updateClinicConfig(
        provider === "gcash" ? { gcashQrUrl: null } : { bdoQrUrl: null },
        db
      );
      return NextResponse.json({ config });
    }

    const file = formData.get("file");
    if (!file || !(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "QR image file is required." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Please upload an image file." }, { status: 400 });
    }

    const ext = file.type === "image/png" ? "png" : "jpg";
    const fileName = `${provider}-qr-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")}.${ext}`;
    const url = await saveMediaFile({
      folder: "qr",
      fileName,
      mimeType: file.type,
      data: new Uint8Array(await file.arrayBuffer()),
      db,
    });

    const config = await updateClinicConfig(
      provider === "gcash" ? { gcashQrUrl: url } : { bdoQrUrl: url },
      db
    );
    return NextResponse.json({ config });
  } catch (err) {
    console.error("POST /api/admin/qr error:", err);
    return NextResponse.json({ error: "Unable to update QR code." }, { status: 500 });
  }
}
