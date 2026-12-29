import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAllBlockedSlots, getDb } from "@/lib/db";
import {
  addDaysToDateISO,
  isValidDateISO,
  isValidTime24,
  timeToMinutes,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      block_date?: string;
      start_time?: string;
      end_time?: string;
      reason?: string;
      repeat_weeks?: number;
    };

    const blockDate = (body.block_date || "").trim();
    const startTime = (body.start_time || "").trim();
    const endTime = (body.end_time || "").trim();
    const reason = (body.reason || "Clinic Schedule Block").trim().slice(0, 140);
    const repeatWeeks = Math.min(8, Math.max(1, Number(body.repeat_weeks || 1)));

    if (!isValidDateISO(blockDate)) {
      return NextResponse.json({ error: "Invalid block date." }, { status: 400 });
    }
    if (!isValidTime24(startTime) || !isValidTime24(endTime)) {
      return NextResponse.json({ error: "Invalid start or end time." }, { status: 400 });
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const nowISO = new Date().toISOString();

    const statements = [];
    for (let w = 0; w < repeatWeeks; w++) {
      const targetDate = addDaysToDateISO(blockDate, w * 7);
      statements.push({
        sql: `
          INSERT INTO blocked_slots (block_date, start_time, end_time, reason, created_at)
          VALUES (?, ?, ?, ?, ?)
        `,
        args: [targetDate, startTime, endTime, reason, nowISO],
      });
    }

    await db.batch(statements, "write");
    const blockedSlots = await getAllBlockedSlots(db);

    return NextResponse.json({ blockedSlots, createdCount: repeatWeeks }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/blocked-slots error:", err);
    return NextResponse.json(
      { error: "Unable to create blocked slot." },
      { status: 500 }
    );
  }
}
