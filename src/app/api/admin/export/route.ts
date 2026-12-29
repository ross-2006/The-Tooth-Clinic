import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getAllAppointments,
  getAllBlockedSlots,
  getClinicConfig,
  getDb,
  getHeroSlides,
  getServices,
} from "@/lib/db";
import { getManilaTodayISO } from "@/lib/time";

export const dynamic = "force-dynamic";

function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    const today = getManilaTodayISO();

    const db = await getDb();
    const [appointments, services, blockedSlots, config, heroSlides] =
      await Promise.all([
        getAllAppointments(db),
        getServices(false, db),
        getAllBlockedSlots(db),
        getClinicConfig(db),
        getHeroSlides(db),
      ]);

    if (format === "json") {
      const payload = {
        exportedAt: new Date().toISOString(),
        clinic: "The Tooth Clinic — Iligan City",
        config,
        heroSlides,
        services,
        appointments,
        blockedSlots,
      };
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="the-tooth-clinic-backup-${today}.json"`,
        },
      });
    }

    const headers = [
      "Reference Code",
      "Status",
      "Date",
      "Start Time",
      "Est. Duration (mins)",
      "Buffer (mins)",
      "Category",
      "Service",
      "Fee Label",
      "Patient Type",
      "Patient Name",
      "Mobile",
      "Facebook / Messenger",
      "Deposit Required",
      "Deposit Amount (PHP)",
      "Payment Ref #",
      "Concern Notes",
      "Admin Notes",
      "Created At",
    ];

    const rows = appointments.map((a) =>
      [
        a.reference_code,
        a.status,
        a.appointment_date,
        a.start_time,
        a.duration_minutes,
        a.buffer_minutes,
        a.service_category,
        a.service_name,
        a.price_label,
        a.patient_type,
        a.patient_name,
        a.patient_phone,
        a.patient_fb,
        a.deposit_required ? "Yes" : "No",
        a.deposit_amount,
        a.payment_ref_no || "",
        a.concern_notes || "",
        a.admin_notes || "",
        a.created_at,
      ]
        .map(csvEscape)
        .join(",")
    );

    // UTF-8 BOM (\uFEFF) ensures Excel renders ₱ and Filipino names cleanly
    const csvContent = `\uFEFF${headers.map(csvEscape).join(",")}\r\n${rows.join("\r\n")}`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="the-tooth-clinic-appointments-${today}.csv"`,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/export error:", err);
    return NextResponse.json(
      { error: "Unable to export clinic backup." },
      { status: 500 }
    );
  }
}
