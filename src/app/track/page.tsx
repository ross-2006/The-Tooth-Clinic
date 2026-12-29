import type { Metadata } from "next";
import { getClinicConfig, getDb } from "@/lib/db";
import { formatTime12h } from "@/lib/time";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import TrackClient from "@/components/TrackClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Appointments",
  description:
    "Check the live status of your appointment at The Tooth Clinic in Iligan City using your TTC-26-XXXX reference code.",
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const config = await getClinicConfig(db);

  const hoursLabel = `Sun – Fri · ${formatTime12h(config.openTime)} – ${formatTime12h(
    config.closeTime
  )} (Sat Closed)`;
  const unitLabel = config.unitDetail
    ? `${config.unitDetail}, Chere Bldg., Poblacion, Iligan City`
    : "Chere Bldg., Del Pilar St., Poblacion, Iligan City";

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5]">
      <PublicNavbar
        activePath="/track"
        hoursLabel={hoursLabel}
        unitLabel={unitLabel}
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <TrackClient initialRef={params.ref || ""} initialConfig={config} />
      </main>
      <PublicFooter config={config} />
    </div>
  );
}
