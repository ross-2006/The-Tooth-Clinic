import {
  expireOverdueDeposits,
  getClinicConfig,
  getDb,
  getHeroSlides,
  getServices,
} from "@/lib/db";
import { getManilaTodayISO, getNextOpenDateISO } from "@/lib/time";
import ClinicLanding from "@/components/ClinicLanding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  await expireOverdueDeposits(db);

  const [services, config, heroSlides] = await Promise.all([
    getServices(true, db),
    getClinicConfig(db),
    getHeroSlides(db),
  ]);

  const todayISO = getManilaTodayISO();
  const defaultDateISO = getNextOpenDateISO(todayISO, 0, config.closedDay);

  return (
    <ClinicLanding
      services={services}
      config={config}
      heroSlides={heroSlides}
      todayISO={todayISO}
      defaultDateISO={defaultDateISO}
    />
  );
}
