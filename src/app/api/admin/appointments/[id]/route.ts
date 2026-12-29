import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { AppointmentStatus } from "@/lib/constants";
import {
  getAppointmentById,
  getClinicConfig,
  getDb,
  getServiceById,
  hasScheduleConflict,
} from "@/lib/db";
import { getDayOfWeekISO, isValidDateISO, isValidTime24 } from "@/lib/time";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set<AppointmentStatus>([
  "PENDING_APPROVAL",
  "PENDING_DEPOSIT",
  "CONFIRMED",
  "RESCHEDULED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
  "EXPIRED",
]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const apptId = Number(id);
    if (!Number.isInteger(apptId) || apptId <= 0) {
      return NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await getAppointmentById(apptId, db);
    if (!existing) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const config = await getClinicConfig(db);

    let nextStatus = existing.status;
    if (typeof body.status === "string") {
      if (!ALLOWED_STATUSES.has(body.status as AppointmentStatus)) {
        return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
      }
      nextStatus = body.status as AppointmentStatus;
    }

    let nextDate = existing.appointment_date;
    let nextStart = existing.start_time;
    let nextServiceId = existing.service_id;
    let nextServiceName = existing.service_name;
    let nextServiceCategory = existing.service_category;
    let nextDuration = existing.duration_minutes;
    let nextBuffer = existing.buffer_minutes;
    let nextPriceLabel = existing.price_label;

    const scheduleChanged =
      (typeof body.appointment_date === "string" &&
        body.appointment_date !== existing.appointment_date) ||
      (typeof body.start_time === "string" && body.start_time !== existing.start_time) ||
      (typeof body.service_id === "number" && body.service_id !== existing.service_id);

    if (typeof body.appointment_date === "string") {
      if (!isValidDateISO(body.appointment_date)) {
        return NextResponse.json({ error: "Invalid appointment date." }, { status: 400 });
      }
      if (getDayOfWeekISO(body.appointment_date) === config.closedDay) {
        return NextResponse.json(
          { error: "Clinic is closed on Saturdays. Please choose a Sunday–Friday date." },
          { status: 400 }
        );
      }
      nextDate = body.appointment_date;
    }

    if (typeof body.start_time === "string") {
      if (!isValidTime24(body.start_time)) {
        return NextResponse.json({ error: "Invalid start time." }, { status: 400 });
      }
      nextStart = body.start_time;
    }

    if (typeof body.service_id === "number" && body.service_id > 0) {
      const svc = await getServiceById(body.service_id, db);
      if (!svc) {
        return NextResponse.json({ error: "Selected service not found." }, { status: 400 });
      }
      nextServiceId = svc.id;
      nextServiceName = svc.name;
      nextServiceCategory = svc.category;
      nextDuration = svc.duration_minutes;
      nextBuffer = svc.buffer_minutes;
      nextPriceLabel = svc.price_label;
    }

    if (
      scheduleChanged &&
      !["CANCELLED", "EXPIRED", "NO_SHOW"].includes(nextStatus)
    ) {
      const conflict = await hasScheduleConflict(
        nextDate,
        nextStart,
        nextDuration + nextBuffer,
        apptId,
        db
      );
      if (conflict) {
        return NextResponse.json(
          {
            error:
              "Selected time overlaps another appointment, lunch break, blocked slot, or closing time.",
          },
          { status: 409 }
        );
      }
    }

    const nextAdminNotes =
      typeof body.admin_notes === "string"
        ? body.admin_notes.trim().slice(0, 500) || null
        : existing.admin_notes;

    const nextPaymentRef =
      typeof body.payment_ref_no === "string"
        ? body.payment_ref_no.trim().slice(0, 80) || null
        : existing.payment_ref_no;

    await db.execute({
      sql: `
        UPDATE appointments
        SET status = ?,
            appointment_date = ?,
            start_time = ?,
            service_id = ?,
            service_name = ?,
            service_category = ?,
            duration_minutes = ?,
            buffer_minutes = ?,
            price_label = ?,
            admin_notes = ?,
            payment_ref_no = ?,
            updated_at = ?
        WHERE id = ?
      `,
      args: [
        nextStatus,
        nextDate,
        nextStart,
        nextServiceId,
        nextServiceName,
        nextServiceCategory,
        nextDuration,
        nextBuffer,
        nextPriceLabel,
        nextAdminNotes,
        nextPaymentRef,
        new Date().toISOString(),
        apptId,
      ],
    });

    const updated = await getAppointmentById(apptId, db);
    return NextResponse.json({ appointment: updated });
  } catch (err) {
    console.error("PATCH /api/admin/appointments/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to update appointment." },
      { status: 500 }
    );
  }
}
