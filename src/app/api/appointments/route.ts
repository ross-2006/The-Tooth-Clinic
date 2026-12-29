import { NextRequest, NextResponse } from "next/server";
import {
  CLINIC_STATIC,
  countActivePendingByPhone,
  expireOverdueDeposits,
  generateReferenceCode,
  getAppointmentByRef,
  getClinicConfig,
  getDb,
  getServiceById,
  hasScheduleConflict,
} from "@/lib/db";
import {
  getDayOfWeekISO,
  getManilaNowMinutes,
  getManilaTodayISO,
  isValidDateISO,
  isValidTime24,
  normalizePhone,
  timeToMinutes,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Invisible anti-spam honeypot
    const honeypot = typeof body.website === "string" ? body.website.trim() : "";
    if (honeypot.length > 0) {
      return NextResponse.json(
        { error: "Submission could not be verified." },
        { status: 400 }
      );
    }

    // Required RA 10173 Data Privacy consent validation (server-side)
    if (body.privacyConsent !== true) {
      return NextResponse.json(
        {
          error:
            "Please confirm your RA 10173 Data Privacy consent before submitting your appointment request.",
        },
        { status: 400 }
      );
    }

    const serviceId = Number(body.serviceId);
    const patientType =
      body.patientType === "RETURNING" ? "RETURNING" : "NEW";
    const patientName =
      typeof body.patientName === "string" ? body.patientName.trim() : "";
    const patientPhone =
      typeof body.patientPhone === "string" ? body.patientPhone.trim() : "";
    const patientFb =
      typeof body.patientFb === "string" ? body.patientFb.trim() : "";
    const appointmentDate =
      typeof body.appointmentDate === "string" ? body.appointmentDate.trim() : "";
    const startTime =
      typeof body.startTime === "string" ? body.startTime.trim() : "";
    const concernNotes =
      typeof body.concernNotes === "string" ? body.concernNotes.trim().slice(0, 600) : "";

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json(
        { error: "Please select a dental service first." },
        { status: 400 }
      );
    }
    if (patientName.length < 2 || patientName.length > 120) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const phoneNorm = normalizePhone(patientPhone);
    if (phoneNorm.length < 7 || phoneNorm.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid mobile number (e.g., 0926 302 2780)." },
        { status: 400 }
      );
    }

    if (!isValidDateISO(appointmentDate)) {
      return NextResponse.json(
        { error: "Please choose a valid appointment date." },
        { status: 400 }
      );
    }
    if (!isValidTime24(startTime)) {
      return NextResponse.json(
        { error: "Please choose a valid appointment time." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await expireOverdueDeposits(db);
    const [config, service] = await Promise.all([
      getClinicConfig(db),
      getServiceById(serviceId, db),
    ]);

    if (!service || !service.is_active) {
      return NextResponse.json(
        { error: "Selected dental service is currently unavailable." },
        { status: 400 }
      );
    }

    const todayISO = getManilaTodayISO();
    if (appointmentDate < todayISO) {
      return NextResponse.json(
        { error: "Past dates cannot be booked. Please pick an upcoming date." },
        { status: 400 }
      );
    }

    if (getDayOfWeekISO(appointmentDate) === config.closedDay) {
      return NextResponse.json(
        {
          error:
            "The Tooth Clinic is closed on Saturdays. Please choose a Sunday–Friday date.",
        },
        { status: 400 }
      );
    }

    if (appointmentDate === todayISO) {
      const nowMins = getManilaNowMinutes();
      if (timeToMinutes(startTime) <= nowMins + 15) {
        return NextResponse.json(
          { error: "That time slot has already passed. Please select a later time." },
          { status: 400 }
        );
      }
    }

    // Anti-spam hold limit: max 2 active pending holds per mobile number -> 429
    const activePending = await countActivePendingByPhone(patientPhone, db);
    if (activePending >= CLINIC_STATIC.maxActivePendingPerPhone) {
      return NextResponse.json(
        {
          error:
            "You already have 2 active pending appointment requests under this mobile number. Please check My Appointments or contact us at 0926 302 2780.",
        },
        { status: 429 }
      );
    }

    const totalBlockMinutes = service.duration_minutes + service.buffer_minutes;
    const conflict = await hasScheduleConflict(
      appointmentDate,
      startTime,
      totalBlockMinutes,
      undefined,
      db
    );
    if (conflict) {
      return NextResponse.json(
        {
          error:
            "Sorry, that time window is no longer available (or overlaps lunch/closing time). Please pick another open slot.",
        },
        { status: 409 }
      );
    }

    const referenceCode = await generateReferenceCode(db);
    const now = new Date();
    const nowISO = now.toISOString();

    const depositRequired = config.depositEnabled;
    const status = depositRequired ? "PENDING_DEPOSIT" : "PENDING_APPROVAL";
    const depositAmount = depositRequired ? Math.max(0, config.depositAmount) : 0;
    const paymentDeadline = depositRequired
      ? new Date(
          now.getTime() + Math.max(1, config.depositHoldHours) * 60 * 60 * 1000
        ).toISOString()
      : null;

    await db.execute({
      sql: `
        INSERT INTO appointments (
          reference_code, service_id, service_name, service_category,
          duration_minutes, buffer_minutes, price_label,
          patient_type, patient_name, patient_phone, patient_phone_norm, patient_fb,
          appointment_date, start_time, status,
          deposit_required, deposit_amount, payment_ref_no, payment_screenshot, payment_deadline,
          concern_notes, admin_notes, privacy_consent, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, NULL, 1, ?, ?)
      `,
      args: [
        referenceCode,
        service.id,
        service.name,
        service.category,
        service.duration_minutes,
        service.buffer_minutes,
        service.price_label,
        patientType,
        patientName,
        patientPhone,
        phoneNorm,
        patientFb,
        appointmentDate,
        startTime,
        status,
        depositRequired ? 1 : 0,
        depositAmount,
        paymentDeadline,
        concernNotes || null,
        nowISO,
        nowISO,
      ],
    });

    const appointment = await getAppointmentByRef(referenceCode, db);

    return NextResponse.json(
      {
        appointment,
        config,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/appointments error:", err);
    return NextResponse.json(
      { error: "Unable to submit appointment request right now. Please try again." },
      { status: 500 }
    );
  }
}
