import { NextRequest, NextResponse } from "next/server";
import { getAppointmentByRef, getClinicConfig, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  try {
    const { ref } = await context.params;
    const cleaned = (ref || "").trim().toUpperCase();
    if (!cleaned || cleaned.length < 5) {
      return NextResponse.json(
        { error: "Please enter a valid appointment reference code (e.g., TTC-26-1018)." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [appointment, config] = await Promise.all([
      getAppointmentByRef(cleaned, db),
      getClinicConfig(db),
    ]);

    if (!appointment) {
      return NextResponse.json(
        { error: "No appointment found with that reference code." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      appointment,
      config,
    });
  } catch (err) {
    console.error("GET /api/appointments/[ref] error:", err);
    return NextResponse.json(
      { error: "Unable to look up appointment right now." },
      { status: 500 }
    );
  }
}
