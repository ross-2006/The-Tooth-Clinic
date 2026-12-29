import type { Metadata } from "next";
import { getEnv } from "@/lib/env";
import "./globals.css";

const siteUrl = getEnv("NEXT_PUBLIC_SITE_URL") || "https://the-tooth-clinic.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Tooth Clinic | Cosmetic & Family Dentistry in Iligan City",
    template: "%s | The Tooth Clinic — Iligan City",
  },
  description:
    "Elevated cosmetic, aesthetic, general, orthodontic, and prosthodontic dental care at 2nd Floor, Room 206, Chere Building, Poblacion, Iligan City. Book your appointment online — Open Sunday to Friday, 9:30 AM – 4:30 PM.",
  icons: {
    icon: "/images/logo.jpg",
    apple: "/images/logo.jpg",
  },
  openGraph: {
    type: "website",
    locale: "en_PH",
    siteName: "The Tooth Clinic",
    title: "The Tooth Clinic — Cosmetic & Family Dentistry in Iligan City",
    description:
      "Book veneers, whitening, oral prophylaxis, braces, crowns, and denture consultations online. Rm 206, Chere Building, Del Pilar St., Poblacion, Iligan City.",
    images: [
      {
        url: "/images/clinic-reception.jpg",
        width: 1200,
        height: 900,
        alt: "The Tooth Clinic Reception — Chere Building, Iligan City",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Tooth Clinic | Cosmetic & Family Dentistry in Iligan City",
    description:
      "Book your dental appointment online in Iligan City. Open Sun–Fri, 9:30 AM – 4:30 PM.",
    images: ["/images/clinic-reception.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAF8F5] text-[#0F172A] antialiased selection:bg-[#EAF2FA] selection:text-[#0A5C87]">
        {children}
      </body>
    </html>
  );
}
