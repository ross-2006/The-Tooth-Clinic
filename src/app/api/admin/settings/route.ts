import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { ClinicConfig } from "@/lib/constants";
import { getDb, updateClinicConfig } from "@/lib/db";
import { isValidTime24, timeToMinutes } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ClinicConfig>;
    const patch: Partial<ClinicConfig> = {};

    if (typeof body.unitDetail === "string") {
      patch.unitDetail = body.unitDetail.trim().slice(0, 120);
    }
    if (typeof body.openTime === "string" && isValidTime24(body.openTime)) {
      patch.openTime = body.openTime;
    }
    if (typeof body.closeTime === "string" && isValidTime24(body.closeTime)) {
      patch.closeTime = body.closeTime;
    }
    if (
      patch.openTime &&
      patch.closeTime &&
      timeToMinutes(patch.closeTime) <= timeToMinutes(patch.openTime)
    ) {
      return NextResponse.json(
        { error: "Closing time must be later than opening time." },
        { status: 400 }
      );
    }

    if (typeof body.lunchEnabled === "boolean") {
      patch.lunchEnabled = body.lunchEnabled;
    }
    if (typeof body.lunchStart === "string" && isValidTime24(body.lunchStart)) {
      patch.lunchStart = body.lunchStart;
    }
    if (typeof body.lunchEnd === "string" && isValidTime24(body.lunchEnd)) {
      patch.lunchEnd = body.lunchEnd;
    }

    if (typeof body.depositEnabled === "boolean") {
      patch.depositEnabled = body.depositEnabled;
    }
    if (typeof body.depositAmount === "number" && !Number.isNaN(body.depositAmount)) {
      patch.depositAmount = Math.max(0, Math.min(50000, Math.round(body.depositAmount)));
    }
    if (
      typeof body.depositHoldHours === "number" &&
      !Number.isNaN(body.depositHoldHours)
    ) {
      patch.depositHoldHours = Math.max(1, Math.min(48, Math.round(body.depositHoldHours)));
    }
    if (typeof body.gcashAccountName === "string") {
      patch.gcashAccountName = body.gcashAccountName.trim().slice(0, 100);
    }
    if (typeof body.gcashAccountNumber === "string") {
      patch.gcashAccountNumber = body.gcashAccountNumber.trim().slice(0, 60);
    }
    if (typeof body.bdoAccountName === "string") {
      patch.bdoAccountName = body.bdoAccountName.trim().slice(0, 100);
    }
    if (typeof body.bdoAccountNumber === "string") {
      patch.bdoAccountNumber = body.bdoAccountNumber.trim().slice(0, 60);
    }
    if (typeof body.specialistName === "string") {
      patch.specialistName = body.specialistName.trim().slice(0, 100);
    }
    if (typeof body.specialistRole === "string") {
      patch.specialistRole = body.specialistRole.trim().slice(0, 120);
    }
    if (typeof body.specialistBio === "string") {
      patch.specialistBio = body.specialistBio.trim().slice(0, 360);
    }

    const db = await getDb();
    const config = await updateClinicConfig(patch, db);
    return NextResponse.json({ config });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "Unable to save clinic settings." },
      { status: 500 }
    );
  }
}
