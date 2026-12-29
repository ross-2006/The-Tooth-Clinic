"use client";

import Link from "next/link";
import { CalendarCheck, Menu, Phone, X } from "lucide-react";
import { useState } from "react";
import { CLINIC_STATIC } from "@/lib/constants";

interface PublicNavbarProps {
  activePath?: "/" | "/track";
  hoursLabel?: string;
  unitLabel?: string;
}

export default function PublicNavbar({
  activePath = "/",
  hoursLabel = "Sun – Fri · 9:30 AM – 4:30 PM (Sat Closed)",
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E1D8] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="The Tooth Clinic Home"
        >
          <div className="h-10 w-10 overflow-hidden rounded-xl border border-[#DFD8CE] bg-white p-0.5 shadow-sm transition-colors group-hover:border-[#0A5C87]">
            <img
              src="/images/logo.jpg"
              alt="The Tooth Clinic official logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight text-[#0F172A] transition-colors group-hover:text-[#0A5C87]">
              The Tooth Clinic
            </span>
            <span className="block text-xs font-medium text-slate-500">
              Poblacion, Iligan City
            </span>
          </div>
        </Link>

        {/* Clean Centered Desktop Nav — Services, My Appointments, Book Now (No Admin Link) */}
        <nav
          className="hidden items-center gap-2 sm:flex"
          aria-label="Primary Navigation"
        >
          <Link
            href="/#services"
            className="rounded-full px-4 py-2 text-[15px] font-semibold text-slate-600 transition-colors hover:bg-[#EAF2FA] hover:text-[#0A5C87]"
          >
            Services
          </Link>
          <Link
            href="/track"
            className={`rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${
              activePath === "/track"
                ? "bg-[#EAF2FA] text-[#0A5C87]"
                : "text-slate-600 hover:bg-[#EAF2FA] hover:text-[#0A5C87]"
            }`}
          >
            My Appointments
          </Link>
          <Link
            href="/#book"
            className="ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A5C87] px-6 py-2.5 text-[15px] font-bold text-white shadow-sm clinic-transition hover:bg-[#07476B] focus:outline-none focus:ring-2 focus:ring-[#0A5C87] focus:ring-offset-2"
          >
            <CalendarCheck className="h-4 w-4" />
            Book Now
          </Link>
        </nav>

        {/* Mobile Quick Action + Toggle */}
        <div className="flex items-center gap-2 sm:hidden">
          <Link
            href="/#book"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0A5C87] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#07476B]"
          >
            Book Now
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD8CE] bg-white text-slate-700 hover:bg-[#F3EEE7]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E7E1D8] bg-white px-4 py-4 shadow-lg sm:hidden">
          <div className="flex flex-col gap-1">
            <Link
              href="/#services"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-3 text-sm font-medium text-slate-700 hover:bg-[#FAF8F5]"
            >
              Services
            </Link>
            <Link
              href="/#book"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-3 text-sm font-medium text-slate-700 hover:bg-[#FAF8F5]"
            >
              Book Now
            </Link>
            <Link
              href="/track"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#EAF2FA] px-3.5 py-3 text-sm font-semibold text-[#0A5C87]"
            >
              My Appointments
            </Link>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
            <p>{hoursLabel}</p>
            <a
              href={`tel:${CLINIC_STATIC.mobileRaw}`}
              className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[#0F172A]"
            >
              <Phone className="h-3.5 w-3.5 text-[#0A5C87]" />
              {CLINIC_STATIC.mobile}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
