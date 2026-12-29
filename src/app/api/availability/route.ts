import { NextRequest, NextResponse } from "next/server";
import {
  getBusyIntervalsForDate,
  getClinicConfig,
  getDb,
  getPublicMonthSummary,
} from "@/lib/db";
import {
  getManilaNowMinutes,
  getManilaTodayISO,
  isValidDateISO,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const monthParam = searchParams.get("month");

    const db = await getDb();
    const config = await getClinicConfig(db);
    const todayISO = getManilaTodayISO();
    const nowMinutes = getManilaNowMinutes();

    const targetDate = dateParam && isValidDateISO(dateParam) ? dateParam : todayISO;
    const targetMonth =
      monthParam && /^\d{4}-\d{2}$/.test(monthParam)
        ? monthParam
        : targetDate.slice(0, 7);

    const [busyIntervals, monthSummary] = await Promise.all([
      getBusyIntervalsForDate(targetDate, undefined, db),
      getPublicMonthSummary(targetMonth, db),
    ]);

    return NextResponse.json({
      date: targetDate,
      month: targetMonth,
      todayISO,
      nowMinutes,
      config: {
        openTime: config.openTime,
        closeTime: config.closeTime,
        closedDay: config.closedDay,
        lunchEnabled: config.lunchEnabled,
        lunchStart: config.lunchStart,
        lunchEnd: config.lunchEnd,
        depositEnabled: config.depositEnabled,
        depositAmount: config.depositAmount,
        depositHoldHours: config.depositHoldHours,
      },
      busyIntervals,
      monthSummary,
    });
  } catch (err) {
    console.error("GET /api/availability error:", err);
    return NextResponse.json(
      { error: "Unable to check availability right now." },
      { status: 500 }
    );
  }
}
