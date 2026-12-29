import { NextResponse } from "next/server";
import {
  expireOverdueDeposits,
  getClinicConfig,
  getDb,
  getHeroSlides,
  getServices,
} from "@/lib/db";
import { getManilaTodayISO, getNextOpenDateISO } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await expireOverdueDeposits(db);
    const [services, config, heroSlides] = await Promise.all([
      getServices(true, db),
      getClinicConfig(db),
      getHeroSlides(db),
    ]);

    const todayISO = getManilaTodayISO();
    const defaultDateISO = getNextOpenDateISO(todayISO, 0, config.closedDay);

    return NextResponse.json({
      services,
      config,
      heroSlides,
      todayISO,
      defaultDateISO,
    });
  } catch (err) {
    console.error("GET /api/bootstrap error:", err);
    return NextResponse.json(
      { error: "Unable to load clinic details right now." },
      { status: 500 }
    );
  }
}
