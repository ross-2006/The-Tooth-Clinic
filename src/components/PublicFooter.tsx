import Link from "next/link";
import { Clock, ExternalLink, MapPin, Phone, ShieldCheck } from "lucide-react";
import { CLINIC_STATIC, ClinicConfig, formatFullAddress } from "@/lib/constants";
import { formatTime12h } from "@/lib/time";

interface PublicFooterProps {
  config: ClinicConfig;
}

export default function PublicFooter({ config }: PublicFooterProps) {
  const fullAddress = formatFullAddress(config);

  return (
    <footer className="bg-[#0B1929] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 overflow-hidden rounded-xl bg-white p-1 shadow-sm">
                <img
                  src="/images/logo.jpg"
                  alt="The Tooth Clinic"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  The Tooth Clinic
                </h3>
                <p className="text-xs text-slate-400">
                  Cosmetic, Aesthetic &amp; Family Dentistry · Iligan City
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              A warm, modern dental sanctuary in the heart of Iligan City — known for
              natural composite &amp; ceramic veneers, teeth whitening, gentle general
              care, orthodontics, and precision prosthodontics.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
              RA 10173 Data Privacy Compliant
            </div>
          </div>

          {/* Location & Hours */}
          <div className="space-y-3.5 text-sm md:col-span-4">
            <h4 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Location &amp; Clinic Hours
            </h4>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#7BA4E8]" />
              <div>
                <p className="font-medium text-white">{fullAddress}</p>
                <p className="text-xs text-slate-400">{config.landmark}</p>
                <a
                  href={CLINIC_STATIC.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200 hover:underline"
                >
                  Open in Google Maps <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <div className="flex items-start gap-2.5 pt-1">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#7BA4E8]" />
              <div className="space-y-0.5 tabular-nums">
                <p className="font-medium text-white">
                  Sun – Fri: {formatTime12h(config.openTime)} –{" "}
                  {formatTime12h(config.closeTime)}
                </p>
                {config.lunchEnabled && (
                  <p className="text-xs text-slate-400">
                    Lunch Break: {formatTime12h(config.lunchStart)} –{" "}
                    {formatTime12h(config.lunchEnd)}
                  </p>
                )}
                <p className="text-xs font-semibold text-rose-300">Saturday: CLOSED</p>
              </div>
            </div>
          </div>

          {/* Direct Contact & Navigation */}
          <div className="space-y-3.5 text-sm md:col-span-3">
            <h4 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Contact Desk
            </h4>
            <div className="space-y-2 tabular-nums">
              <a
                href={`tel:${config.mobile.replace(/\s+/g, "")}`}
                className="flex items-center gap-2 font-semibold text-white transition-colors hover:text-sky-300"
              >
                <Phone className="h-4 w-4 text-[#7BA4E8]" />
                {config.mobile}
              </a>
              <a
                href={`tel:${config.landline.replace(/[^\d+]/g, "")}`}
                className="flex items-center gap-2 text-slate-300 transition-colors hover:text-sky-300"
              >
                <Phone className="h-4 w-4 text-slate-500" />
                {config.landline}
              </a>
              <a
                href={config.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-sky-300 hover:underline"
              >
                Facebook: TheToothClinic
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-3 text-xs">
              <Link href="/#services" className="text-slate-300 hover:text-white">
                Our Dental Services
              </Link>
              <Link href="/#book" className="text-slate-300 hover:text-white">
                Book an Appointment
              </Link>
              <Link href="/track" className="text-slate-300 hover:text-white">
                My Appointments
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Copyright + Discreet Staff Portal Link */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} The Tooth Clinic · Iligan City, Philippines.</p>
          <div className="flex items-center gap-4">
            <span>All treatment fees confirmed upon in-clinic assessment.</span>
            <Link
              href="/admin"
              className="text-slate-500 transition-colors hover:text-slate-200"
            >
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
