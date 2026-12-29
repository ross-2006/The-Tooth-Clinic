import type { Metadata } from "next";
import { isAdminAuthenticated } from "@/lib/auth";
import AdminPortalClient from "@/components/AdminPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clinic Staff Portal",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return <AdminPortalClient initialAuthenticated={authenticated} />;
}
