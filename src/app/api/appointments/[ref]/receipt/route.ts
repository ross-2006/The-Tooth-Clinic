import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAppointmentByRef, getDb } from "@/lib/db";
import { saveMediaFile } from "@/lib/media";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB safety ceiling after client compression

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  try {
    const { ref } = await context.params;
    const cleaned = (ref || "").trim().toUpperCase();
    const db = await getDb();
    const appointment = await getAppointmentByRef(cleaned, db);

    if (!appointment) {
      return NextResponse.json(
        { error: "Appointment not found." },
        { status: 404 }
      );
    }

    if (appointment.status === "EXPIRED" || appointment.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Cannot attach a receipt to an expired or cancelled appointment." },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const paymentRefNoRaw = formData.get("paymentRefNo");
    const paymentRefNo =
      typeof paymentRefNoRaw === "string" ? paymentRefNoRaw.trim().slice(0, 80) : null;
    const file = formData.get("file");

    let screenshotUrl = appointment.payment_screenshot;

    if (file && file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/")) {
        return NextResponse.json(
          { error: "Receipt must be an image file (JPG, PNG, or WebP)." },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Image is too large. Please try a smaller screenshot." },
          { status: 400 }
        );
      }

      const ext = file.type === "image/png" ? "png" : "jpg";
      const fileName = `${appointment.reference_code.toLowerCase()}-${Date.now()}-${crypto
        .randomBytes(3)
        .toString("hex")}.${ext}`;
      const arrayBuf = await file.arrayBuffer();

      screenshotUrl = await saveMediaFile({
        folder: "receipts",
        fileName,
        mimeType: file.type,
        data: new Uint8Array(arrayBuf),
        db,
      });
    }

    if (!screenshotUrl && !paymentRefNo) {
      return NextResponse.json(
        { error: "Please attach a receipt image or enter a payment reference number." },
        { status: 400 }
      );
    }

    await db.execute({
      sql: `
        UPDATE appointments
        SET payment_ref_no = COALESCE(?, payment_ref_no),
            payment_screenshot = COALESCE(?, payment_screenshot),
            updated_at = ?
        WHERE id = ?
      `,
      args: [
        paymentRefNo || null,
        screenshotUrl || null,
        new Date().toISOString(),
        appointment.id,
      ],
    });

    const updated = await getAppointmentByRef(cleaned, db);
    return NextResponse.json({ appointment: updated });
  } catch (err) {
    console.error("POST /api/appointments/[ref]/receipt error:", err);
    return NextResponse.json(
      { error: "Unable to upload payment receipt right now." },
      { status: 500 }
    );
  }
}
