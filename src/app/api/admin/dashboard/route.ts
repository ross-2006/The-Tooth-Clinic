import { NextResponse } from "next/server";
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

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const [appointments, services, blockedSlots, config, heroSlides] =
      await Promise.all([
        getAllAppointments(db),
        getServices(false, db),
        getAllBlockedSlots(db),
        getClinicConfig(db),
        getHeroSlides(db),
      ]);

    const todayISO = getManilaTodayISO();
    const pendingCount = appointments.filter(
      (a) => a.status === "PENDING_APPROVAL" || a.status === "PENDING_DEPOSIT"
    ).length;
    const todayConfirmedCount = appointments.filter(
      (a) =>
        a.appointment_date === todayISO &&
        (a.status === "CONFIRMED" || a.status === "RESCHEDULED")
    ).length;
    const completedTodayCount = appointments.filter(
      (a) => a.appointment_date === todayISO && a.status === "COMPLETED"
    ).length;

    return NextResponse.json({
      todayISO,
      metrics: {
        pendingCount,
        todayConfirmedCount,
        completedTodayCount,
      },
      appointments,
      services,
      blockedSlots,
      config,
      heroSlides,
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return NextResponse.json(
      { error: "Unable to load admin dashboard." },
      { status: 500 }
    );
  }
}
