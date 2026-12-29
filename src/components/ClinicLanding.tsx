"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  HeartHandshake,
  MapPin,
  Phone,
  Quote,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import {
  CLINICAL_CASES,
  CLINIC_SPACE_GALLERY,
  CLINIC_STATIC,
  ClinicConfig,
  HeroSlide,
  SANCTUARY_CREDIBILITY_SLIDES,
  SERVICE_CATEGORIES,
  ServiceCategory,
  ServiceItem,
  VERIFIED_PATIENT_STORY,
  formatFullAddress,
} from "@/lib/constants";
import { formatTime12h } from "@/lib/time";
import PublicNavbar from "./PublicNavbar";
import PublicFooter from "./PublicFooter";
import BookingWizard from "./BookingWizard";

interface ClinicLandingProps {
  services: ServiceItem[];
  config: ClinicConfig;
  heroSlides: HeroSlide[];
  todayISO: string;
  defaultDateISO: string;
}

const CATEGORY_ICON_MAP = {
  "Cosmetic Dentistry": Sparkles,
  "General Dentistry": Stethoscope,
  Orthodontics: Smile,
  Prosthodontics: Award,
} as const;

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 88;
  window.scrollTo({ top, behavior: "smooth" });
}

export default function ClinicLanding({
  services,
  config,
  heroSlides,
  todayISO,
  defaultDateISO,
}: ClinicLandingProps) {
  // Auto cross-fade indices for Hero & Dental Sanctuary Pageantry Showcase
  const [slideIdx, setSlideIdx] = useState(0);
  const [sanctuaryIdx, setSanctuaryIdx] = useState(0);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (SANCTUARY_CREDIBILITY_SLIDES.length <= 1) return;
    const timer = setInterval(() => {
      setSanctuaryIdx((prev) => (prev + 1) % SANCTUARY_CREDIBILITY_SLIDES.length);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  // Floating Hero Appointment Finder Bar state
  const [finderCategory, setFinderCategory] = useState<ServiceCategory>(
    "Cosmetic Dentistry"
  );
  const finderServices = useMemo(
    () => services.filter((s) => s.category === finderCategory),
    [services, finderCategory]
  );
  const [finderServiceId, setFinderServiceId] = useState<number>(
    () =>
      services.find((s) => s.category === "Cosmetic Dentistry")?.id ??
      services[0]?.id ??
      0
  );
  const [finderDate, setFinderDate] = useState<string>(defaultDateISO);

  // Services Bento, Clinic Suite Switcher, Smile Cases & FAQ state
  const [activeSpecialty, setActiveSpecialty] = useState<"ALL" | ServiceCategory>(
    "Cosmetic Dentistry"
  );
  const [activeSuiteIdx, setActiveSuiteIdx] = useState(0);
  const [caseFilter, setCaseFilter] = useState<"ALL" | ServiceCategory>("ALL");
  const [lightboxCase, setLightboxCase] = useState<
    (typeof CLINICAL_CASES)[number] | null
  >(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  // Preselection pushed to BookingWizard
  const [preselectedServiceId, setPreselectedServiceId] = useState<number | null>(null);
  const [preselectedDate, setPreselectedDate] = useState<string | null>(null);

  const fullAddress = formatFullAddress(config);
  const activeSanctuarySlide =
    SANCTUARY_CREDIBILITY_SLIDES[sanctuaryIdx] ?? SANCTUARY_CREDIBILITY_SLIDES[0];

  const hoursLabel = `Sun – Fri · ${formatTime12h(config.openTime)} – ${formatTime12h(
    config.closeTime
  )} (Sat Closed)`;

  const suiteShowcase = useMemo(
    () => [
      {
        src: "/images/clinic-operatory-1.jpg",
        label: "Main Operatory Suite",
      },
      ...CLINIC_SPACE_GALLERY.slice(0, 4).map((s) => ({
        src: s.src,
        label: s.title,
      })),
    ],
    []
  );

  const displayedServices = useMemo(() => {
    if (activeSpecialty === "ALL") return services;
    return services.filter((s) => s.category === activeSpecialty);
  }, [services, activeSpecialty]);

  const filteredCases = useMemo(
    () =>
      caseFilter === "ALL"
        ? CLINICAL_CASES
        : CLINICAL_CASES.filter((c) => c.category === caseFilter),
    [caseFilter]
  );

  const consultationService = useMemo(
    () =>
      services.find((s) => s.name.toLowerCase().includes("consultation")) ??
      services[0] ??
      null,
    [services]
  );

  const faqs = useMemo(
    () => [
      {
        q: "Do I need to pay online when booking an appointment?",
        a: config.depositEnabled
          ? `A reservation deposit of ₱${config.depositAmount.toLocaleString()} is currently enabled to hold your chair time (held for ${config.depositHoldHours} hours). All treatment fees are confirmed in person upon assessment.`
          : "No upfront online payment is required. Submit your preferred slot to receive a TTC-26-XXXX reference code, and our clinic secretary will confirm your appointment via SMS or Messenger.",
      },
      {
        q: "What are your clinic hours? Are you open on Saturdays?",
        a: `We are open Sunday through Friday from ${formatTime12h(
          config.openTime
        )} to ${formatTime12h(config.closeTime)}${
          config.lunchEnabled
            ? ` (with a daily lunch & sterilization break from ${formatTime12h(
                config.lunchStart
              )} to ${formatTime12h(config.lunchEnd)})`
            : ""
        }. We are CLOSED every Saturday.`,
      },
      {
        q: "Where exactly is The Tooth Clinic located?",
        a: `We are at ${fullAddress} — ${config.landmark}. You can also search "The Tooth Clinic" on Google Maps for exact directions.`,
      },
      {
        q: "How are treatment fees determined?",
        a: "Because every smile and tooth condition is unique, treatment fees are provided transparently upon in-person clinical assessment before any procedure begins.",
      },
      {
        q: "How do I check if my appointment is confirmed?",
        a: 'Save your TTC-26-XXXX reference code and check "My Appointments" anytime in the top menu to see live status updates (Pending Approval, Confirmed, or Rescheduled).',
      },
    ],
    [config, fullAddress]
  );

  function handleFinderCategoryChange(cat: ServiceCategory) {
    setFinderCategory(cat);
    const first = services.find((s) => s.category === cat);
    if (first) setFinderServiceId(first.id);
  }

  function handleBookProcedure(serviceId: number, dateISO?: string) {
    setPreselectedServiceId(serviceId);
    if (dateISO) setPreselectedDate(dateISO);
    scrollToSection("book");
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#0F172A]">
      <PublicNavbar activePath="/" hoursLabel={hoursLabel} />

      {/* =================================================================== */}
      {/* REGION 1: FULL-BLEED CROSS-FADING HERO + FLOATING APPOINTMENT BAR   */}
      {/* =================================================================== */}
      <section className="bg-[#FAF8F5] pb-14 pt-4 sm:pb-20 sm:pt-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Panoramic Architectural Hero Canvas with Smooth Auto Cross-Fade */}
          <div className="relative overflow-hidden rounded-[28px] bg-[#0B1929] shadow-xl shadow-slate-900/15 sm:rounded-[34px]">
            <div className="relative min-h-[500px] w-full sm:min-h-[570px] lg:min-h-[620px]">
              {/* Stacked Cross-Fading Clinic Interior Photos */}
              {heroSlides.map((slide, idx) => {
                const isActive = idx === slideIdx;
                return (
                  <img
                    key={`${slide.src}-${idx}`}
                    src={slide.src}
                    alt={slide.tag}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-1000 ease-in-out ${
                      isActive ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"
                    }`}
                  />
                );
              })}

              {/* Warm Marine Editorial Scrim for Clear Typography Hierarchy */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#0B1929]/90 via-[#0B1929]/55 to-[#0B1929]/20"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0B1929]/85 via-transparent to-[#0B1929]/25"
                aria-hidden="true"
              />

              {/* Top Overlay Badge */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 p-5 sm:p-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0B1929]/55 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md sm:text-sm">
                  <MapPin className="h-4 w-4 text-sky-300" />
                  <span>2nd Floor, Rm 206 · Chere Bldg., Poblacion, Iligan City</span>
                </div>

                {/* Subtle Passive Cross-Fade Indicator Dots */}
                {heroSlides.length > 1 && (
                  <div
                    className="flex items-center gap-2 rounded-full border border-white/15 bg-[#0B1929]/45 px-3 py-2 backdrop-blur-md"
                    aria-label="Clinic gallery progress"
                  >
                    {heroSlides.map((slide, idx) => (
                      <button
                        key={`${slide.src}-dot-${idx}`}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`Show clinic photo ${idx + 1}`}
                        className={`h-2 rounded-full transition-all duration-500 ${
                          idx === slideIdx
                            ? "w-6 bg-sky-300"
                            : "w-2 bg-white/40 hover:bg-white/75"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Hero Main Editorial Content (Commanding Scale) */}
              <div className="relative z-10 flex min-h-[390px] flex-col justify-end px-5 pb-16 pt-12 sm:min-h-[460px] sm:px-10 sm:pb-24 lg:px-12">
                <div className="max-w-2xl space-y-5">
                  <span className="inline-block text-xs font-bold uppercase tracking-[0.2em] text-sky-300 sm:text-sm">
                    Cosmetic · Restorative · Orthodontics · Prosthodontics
                  </span>

                  <h1
                    className="font-display font-extrabold leading-[1.04] tracking-tight text-white"
                    style={{ fontSize: "clamp(2.75rem, 5.4vw, 4.4rem)" }}
                  >
                    Confident Smiles.{" "}
                    <span className="block text-[#8CC0F5]">Gentle Dental Care.</span>
                  </h1>

                  <p className="max-w-xl text-base leading-relaxed text-slate-100 sm:text-lg lg:text-xl">
                    Experience calm, hospital-grade cosmetic and family dentistry in
                    Iligan City — trusted for natural veneers, teeth whitening, braces,
                    and precision dentures.
                  </p>

                  {/* Verified Clinic Hours & Direct Call Chips */}
                  <div className="flex flex-wrap items-center gap-3 pt-2 text-sm text-slate-100 tabular-nums">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 font-medium backdrop-blur-sm">
                      <Clock className="h-4 w-4 text-sky-300" />
                      Sun – Fri · {formatTime12h(config.openTime)} –{" "}
                      {formatTime12h(config.closeTime)} (Sat Closed)
                    </span>
                    <a
                      href={`tel:${config.mobile.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                    >
                      <Phone className="h-4 w-4 text-sky-300" />
                      {config.mobile}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FLOATING INSTANT APPOINTMENT FINDER BAR (Larger Inputs & Primary CTA) */}
          <div className="relative z-20 mx-2 -mt-10 rounded-2xl border border-[#DFD8CE] bg-white p-4 shadow-clinic sm:mx-6 sm:-mt-12 sm:p-6">
            <div className="grid items-end gap-4 md:grid-cols-12">
              <div className="md:col-span-3">
                <label
                  htmlFor="hero-specialty"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-[#0A5C87]"
                >
                  01 · Dental Specialty
                </label>
                <select
                  id="hero-specialty"
                  value={finderCategory}
                  onChange={(e) =>
                    handleFinderCategoryChange(e.target.value as ServiceCategory)
                  }
                  className="w-full rounded-xl border border-[#DFD8CE] bg-[#FAF8F5] px-4 py-3.5 text-[15px] font-semibold text-[#0F172A] focus:border-[#0A5C87] focus:bg-white focus:outline-none"
                >
                  {SERVICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="hero-procedure"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-[#0A5C87]"
                >
                  02 · Select Procedure
                </label>
                <select
                  id="hero-procedure"
                  value={finderServiceId}
                  onChange={(e) => setFinderServiceId(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#DFD8CE] bg-[#FAF8F5] px-4 py-3.5 text-[15px] font-semibold text-[#0F172A] tabular-nums focus:border-[#0A5C87] focus:bg-white focus:outline-none"
                >
                  {finderServices.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name} · Est. {svc.duration_minutes}m
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="hero-date"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-[#0A5C87]"
                >
                  03 · Preferred Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="hero-date"
                    type="date"
                    min={todayISO}
                    value={finderDate}
                    onChange={(e) => setFinderDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD8CE] bg-[#FAF8F5] py-3.5 pl-10 pr-2.5 text-[15px] font-semibold text-[#0F172A] tabular-nums focus:border-[#0A5C87] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => handleBookProcedure(finderServiceId, finderDate)}
                  className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A5C87] px-6 py-3.5 text-base font-bold text-white shadow-md shadow-[#0A5C87]/20 clinic-transition hover:bg-[#07476B]"
                >
                  <span>Find Open Slots</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Pillar Trust Bar */}
          <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: HeartHandshake,
                title: "Comfort-First Dentistry",
                sub: "Unhurried, gentle care for every age",
              },
              {
                icon: Sparkles,
                title: "Cosmetic Veneer Craft",
                sub: "Direct composite, Emax & Zirconia",
              },
              {
                icon: ShieldCheck,
                title: "15-Min Sterile Buffer",
                sub: "Chairside disinfection between visits",
              },
              {
                icon: Award,
                title: "Trusted in Iligan City",
                sub: "Chosen by families & pageant winners",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3.5 rounded-2xl border border-[#E7E1D8] bg-white/85 px-4 py-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FA] text-[#0A5C87]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="leading-snug">
                    <p className="font-display text-sm font-bold text-[#0F172A]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* REGION 2: HORIZONTAL SPECIALTY TAB BAR (Stronger Type Hierarchy)    */}
      {/* =================================================================== */}
      <div className="border-y border-[#E5DFD6] bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 sm:justify-between sm:px-6">
          {SERVICE_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat];
            const active = activeSpecialty === cat;
            const count = services.filter((s) => s.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveSpecialty(cat);
                  scrollToSection("services");
                }}
                className={`relative flex shrink-0 items-center gap-2.5 px-4 py-4 text-sm font-bold transition-colors sm:text-[15px] ${
                  active ? "text-[#0A5C87]" : "text-slate-500 hover:text-[#0F172A]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-[#0A5C87]" : "text-slate-400"}`}
                />
                <span>{cat}</span>
                <span className="rounded-full bg-[#F3EEE7] px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                  {count}
                </span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#0A5C87]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setActiveSpecialty("ALL");
              scrollToSection("services");
            }}
            className={`relative flex shrink-0 items-center gap-2 px-4 py-4 text-sm font-bold transition-colors sm:text-[15px] ${
              activeSpecialty === "ALL"
                ? "text-[#0A5C87]"
                : "text-slate-500 hover:text-[#0F172A]"
            }`}
          >
            <span>All Services</span>
            <span className="rounded-full bg-[#F3EEE7] px-2.5 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
              {services.length}
            </span>
            {activeSpecialty === "ALL" && (
              <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#0A5C87]" />
            )}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* REGION 3: NUMBERED SERVICES BENTO GRID (Cerulean-Mist Surface)      */}
      {/* Clean grid — removed unnecessary Modern Operatory photo card        */}
      {/* =================================================================== */}
      <section id="services" className="scroll-mt-20 bg-[#EEF4F9] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
                Our Dental Services
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.12] text-[#0F172A] sm:text-4xl lg:text-[2.65rem]">
                {activeSpecialty === "ALL"
                  ? "Complete Clinic Treatment Menu"
                  : activeSpecialty}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
                Every visit starts with an honest clinical assessment — fees are shared
                transparently in person before any treatment begins.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {activeSpecialty !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setActiveSpecialty("ALL")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C5DBF0] bg-white px-5 py-2.5 text-sm font-bold text-[#0A5C87] shadow-sm transition-colors hover:bg-[#0A5C87] hover:text-white"
                >
                  View All {services.length} Services
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSpecialty("Cosmetic Dentistry")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C5DBF0] bg-white px-5 py-2.5 text-sm font-bold text-[#0A5C87] shadow-sm transition-colors hover:bg-[#0A5C87] hover:text-white"
                >
                  Filter by Specialty
                </button>
              )}
            </div>
          </div>

          {/* Numbered Services Bento Grid */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayedServices.map((svc, idx) => {
              const Icon = CATEGORY_ICON_MAP[svc.category] ?? Stethoscope;
              const numLabel = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={svc.id}
                  className="group flex flex-col justify-between rounded-2xl border border-[#DCE8F3] bg-white p-6 shadow-sm clinic-transition hover:-translate-y-0.5 hover:border-[#0A5C87]/45 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="font-display text-4xl font-light tracking-tight text-[#D2E2F0] tabular-nums transition-colors group-hover:text-[#7BA4E8]">
                        {numLabel}
                      </span>
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2FA] text-[#0A5C87]">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>

                    <div className="mt-4">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5B7FD6]">
                        {svc.category}
                      </span>
                      <h3 className="mt-1 font-display text-xl font-bold leading-snug text-[#0F172A]">
                        {svc.name}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
                        {svc.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <div className="mb-3.5 flex items-center justify-between text-xs tabular-nums sm:text-sm">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                        <Clock className="h-4 w-4 text-[#0A5C87]" />
                        Est. {svc.duration_minutes} mins
                      </span>
                      <span className="rounded-full border border-[#EAE4DB] bg-[#FAF8F5] px-3 py-1 text-xs font-semibold text-slate-700">
                        {svc.price_label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBookProcedure(svc.id)}
                      className="inline-flex min-h-[46px] w-full items-center justify-between rounded-xl bg-[#EAF2FA]/85 px-4 py-3 text-sm font-bold text-[#0A5C87] transition-colors group-hover:bg-[#0A5C87] group-hover:text-white"
                    >
                      <span>Make an appointment</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Logo-Matched Deep Cerulean Consultation Card */}
            <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0A5C87] via-[#0B5077] to-[#235796] p-7 text-white shadow-md">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-sky-100">
                  <Sparkles className="h-4 w-4" />
                  Not Sure Where to Start?
                </div>
                <h3 className="mt-5 font-display text-2xl font-extrabold leading-snug">
                  Begin with a Personalized Dental Check-up
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-sky-100/95">
                  Meet with Dr. Judith and our care team to discuss your smile goals,
                  review options, and get transparent pricing in person.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  consultationService
                    ? handleBookProcedure(consultationService.id)
                    : scrollToSection("book")
                }
                className="mt-7 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0A5C87] shadow-sm transition-colors hover:bg-[#EAF2FA] sm:text-base"
              >
                Book a Consultation
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* REGION 4: DENTAL SANCTUARY — CURATED PAGEANTRY CROSS-FADE + SUITES  */}
      {/* Removed 4-card strip below; folded all pageantry into smooth fade   */}
      {/* =================================================================== */}
      <section id="clinic" className="bg-[#FAF8F5] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
              Trusted Local Expertise
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.12] text-[#0F172A] sm:text-4xl lg:text-[2.65rem]">
              Personal Care in a{" "}
              <span className="text-[#0A5C87]">Warm, Modern</span> Dental Sanctuary
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT: Lead Specialist + Curated Cross-Fading Pageantry Showcase (7 cols) */}
            <div className="grid overflow-hidden rounded-3xl border border-[#E5DFD6] bg-white shadow-sm sm:grid-cols-12 lg:col-span-7">
              {/* Curated Fading Portrait Frame (All Pageantry Individuals + Dr. Judith) */}
              <div className="relative min-h-[340px] bg-[#0B1929] sm:col-span-6 sm:min-h-[440px]">
                {SANCTUARY_CREDIBILITY_SLIDES.map((slide, idx) => {
                  const isActive = idx === sanctuaryIdx;
                  return (
                    <img
                      key={slide.src}
                      src={slide.src}
                      alt={`${slide.title} — ${slide.tag}`}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-1000 ease-in-out ${
                        isActive ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"
                      }`}
                    />
                  );
                })}

                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B1929]/90 via-[#0B1929]/45 to-transparent"
                  aria-hidden="true"
                />

                {/* Active Pageantry / Credibility Caption + Dot Indicators */}
                <div className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-between gap-2">
                  <div className="min-w-0 text-white">
                    <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200 backdrop-blur-sm">
                      {activeSanctuarySlide?.tag}
                    </span>
                    <p className="mt-1 truncate font-display text-sm font-bold text-white sm:text-base">
                      {activeSanctuarySlide?.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 pb-1">
                    {SANCTUARY_CREDIBILITY_SLIDES.map((slide, idx) => (
                      <button
                        key={`${slide.src}-sdot`}
                        type="button"
                        onClick={() => setSanctuaryIdx(idx)}
                        aria-label={`View ${slide.title}`}
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                          idx === sanctuaryIdx
                            ? "w-5 bg-sky-300"
                            : "w-1.5 bg-white/45 hover:bg-white/80"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Specialist Copy & Verified Patient Quote */}
              <div className="flex flex-col justify-between p-6 sm:col-span-6 sm:p-7">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#0A5C87]">
                    Our Lead Specialist
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-extrabold leading-tight text-[#0F172A]">
                    {config.specialistName}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#5B7FD6]">
                    {config.specialistRole}
                  </p>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                    {config.specialistBio}
                  </p>

                  <ul className="mt-4 space-y-2 text-sm font-medium text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0A5C87]" />
                      Direct Composite, Emax &amp; Zirconia Veneers
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0A5C87]" />
                      Gentle Preventive, Ortho &amp; Denture Care
                    </li>
                  </ul>

                  {/* Real Verified Patient Review */}
                  <div className="mt-5 rounded-2xl border border-[#E7E1D8] bg-[#FAF8F5] p-4">
                    <Quote className="h-4 w-4 text-[#5B7FD6]" />
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 italic sm:text-[13px]">
                      &ldquo;{VERIFIED_PATIENT_STORY.quote}&rdquo;
                    </p>
                    <p className="mt-2 text-xs font-bold text-[#0F172A]">
                      — {VERIFIED_PATIENT_STORY.author}{" "}
                      <span className="font-normal text-slate-500">
                        · Verified Patient
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => scrollToSection("book")}
                    className="inline-flex min-h-[50px] w-full items-center justify-center gap-3 rounded-full bg-[#0A5C87] py-2.5 pl-6 pr-2.5 text-sm font-bold text-white shadow-md shadow-[#0A5C87]/15 transition-colors hover:bg-[#07476B] sm:w-auto sm:text-base"
                  >
                    <span>Book Your Consultation</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0A5C87]">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT: Inside The Tooth Clinic Suite Switcher (5 cols) */}
            <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E5DFD6] bg-white p-6 shadow-sm lg:col-span-5">
              <div>
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Inside The Tooth Clinic
                  </h3>
                  <span className="rounded-full bg-[#EAF2FA] px-3 py-1 text-xs font-semibold text-[#0A5C87]">
                    {suiteShowcase[activeSuiteIdx]?.label}
                  </span>
                </div>

                <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-[#F3EEE7]">
                  <img
                    src={suiteShowcase[activeSuiteIdx]?.src}
                    alt={suiteShowcase[activeSuiteIdx]?.label}
                    className="h-full w-full object-cover transition-all duration-300"
                  />
                </div>

                {/* 5-Photo Interactive Interior Switcher */}
                <div className="mt-3.5 grid grid-cols-5 gap-2">
                  {suiteShowcase.map((suite, idx) => (
                    <button
                      key={suite.src}
                      type="button"
                      onClick={() => setActiveSuiteIdx(idx)}
                      className={`aspect-square overflow-hidden rounded-xl border-2 transition-all ${
                        idx === activeSuiteIdx
                          ? "border-[#0A5C87] ring-2 ring-[#0A5C87]/20"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                      title={suite.label}
                    >
                      <img
                        src={suite.src}
                        alt={suite.label}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 divide-x divide-[#EAE4DB] rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4 tabular-nums">
                <div className="pr-3">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Open Sun – Fri
                  </span>
                  <span className="mt-1 block font-display text-sm font-bold text-[#0F172A] sm:text-base">
                    {formatTime12h(config.openTime)} – {formatTime12h(config.closeTime)}
                  </span>
                </div>
                <div className="pl-3">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Location
                  </span>
                  <span className="mt-1 block font-display text-sm font-bold text-[#0A5C87] sm:text-base">
                    {config.unitDetail || "Rm 206"}, Chere Bldg.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* REGION 5: SMILE TRANSFORMATIONS BAND (Soft Periwinkle-Sky Mist)     */}
      {/* =================================================================== */}
      <section className="border-y border-[#D4E3F3] bg-[#E8F1FA] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
                Real Patient Results
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.12] text-[#0F172A] sm:text-4xl lg:text-[2.65rem]">
                Smile Transformations
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
                Browse documented before-and-after cases across composite veneers,
                tooth-colored restorations, orthodontics, and SR Ivocap dentures.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["ALL", ...SERVICE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCaseFilter(cat)}
                  className={`min-h-[42px] rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                    caseFilter === cat
                      ? "bg-[#0A5C87] text-white shadow-sm"
                      : "border border-[#C5DBF0] bg-white/90 text-slate-700 hover:bg-white hover:text-[#0A5C87]"
                  }`}
                >
                  {cat === "ALL" ? "All Cases" : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCases.map((item) => {
              const Icon = CATEGORY_ICON_MAP[item.category] ?? Sparkles;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxCase(item)}
                  className="group overflow-hidden rounded-2xl border border-white bg-white text-left shadow-sm clinic-transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                    <img
                      src={item.src}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0A5C87] shadow-sm">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FA] text-[#0A5C87]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-bold text-[#0F172A]">
                          {item.title}
                        </h3>
                        <p className="truncate text-sm text-slate-500">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0A5C87]" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* REGION 6: ONLINE APPOINTMENT BOOKING DESK (Crisp White Surface)     */}
      {/* =================================================================== */}
      <section id="book" className="scroll-mt-20 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
                Online Scheduling
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.12] text-[#0F172A] sm:text-4xl lg:text-[2.65rem]">
                Book Your Clinic Appointment
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
                Pick a procedure, view real-time operating slots (Sun – Fri,{" "}
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatTime12h(config.openTime)} – {formatTime12h(config.closeTime)}
                </span>
                ), and receive an instant{" "}
                <span className="font-bold text-[#0F172A]">TTC-26-XXXX</span> reference
                code.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C5DBF0] bg-[#EAF2FA] px-4 py-2.5 text-xs font-bold text-[#0A5C87] sm:text-sm">
              <ShieldCheck className="h-4 w-4" />
              RA 10173 Protected · Instant Reference Slip
            </div>
          </div>

          <BookingWizard
            services={services}
            config={config}
            todayISO={todayISO}
            defaultDateISO={defaultDateISO}
            preselectedServiceId={preselectedServiceId}
            preselectedDate={preselectedDate}
            onClearPreselect={() => {
              setPreselectedServiceId(null);
              setPreselectedDate(null);
            }}
          />
        </div>
      </section>

      {/* =================================================================== */}
      {/* REGION 7: FAQ + RECEPTION + LOCATION TRIO (Warm Travertine Surface) */}
      {/* =================================================================== */}
      <section className="border-t border-[#E5DFD6] bg-[#F3EEE7] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Card 1: Interactive FAQ Accordion */}
            <div className="rounded-3xl border border-[#E5DFD6] bg-white p-6 shadow-sm sm:p-7 lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
                Questions?
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                We&apos;ve Got Answers
              </h2>

              <div className="mt-5 divide-y divide-slate-100">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.q} className="py-3.5">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 text-left text-[15px] font-bold text-[#0F172A] transition-colors hover:text-[#0A5C87]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            isOpen ? "rotate-180 text-[#0A5C87]" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 pr-4 text-sm leading-relaxed text-slate-600">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card 2: Authentic Reception Photo Showcase */}
            <div className="relative min-h-[320px] overflow-hidden rounded-3xl border border-[#E5DFD6] bg-slate-900 shadow-sm lg:col-span-3">
              <img
                src="/images/clinic-reception.jpg"
                alt="The Tooth Clinic reception wall at Chere Building"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1929]/85 via-transparent to-transparent" />
              <div className="absolute inset-x-5 bottom-5 text-white">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
                  Our Reception
                </span>
                <p className="mt-0.5 font-display text-base font-bold">
                  {config.unitDetail || "Room 206"}, Chere Building
                </p>
              </div>
            </div>

            {/* Card 3: Direct Location, Hours & Secretary Contact */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#E5DFD6] bg-white p-6 shadow-sm sm:p-7 lg:col-span-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
                  Visit Our Clinic
                </span>
                <h3 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F172A]">
                  Find Us in Poblacion
                </h3>
                <p className="mt-2.5 text-[15px] font-semibold text-[#0F172A]">
                  {fullAddress}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  {config.landmark}.
                </p>

                <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-sm tabular-nums">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Sunday – Friday</dt>
                    <dd className="font-bold text-[#0F172A]">
                      {formatTime12h(config.openTime)} – {formatTime12h(config.closeTime)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Saturday</dt>
                    <dd className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600">
                      CLOSED
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Secretary Mobile</dt>
                    <dd className="font-bold text-[#0A5C87]">{config.mobile}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Landline</dt>
                    <dd className="font-semibold text-[#0F172A]">{config.landline}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <a
                  href={CLINIC_STATIC.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#07476B]"
                >
                  <MapPin className="h-4 w-4" />
                  Google Maps
                </a>
                <a
                  href={`tel:${config.mobile.replace(/\s+/g, "")}`}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#DFD8CE] bg-[#FAF8F5] px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:border-[#0A5C87] hover:text-[#0A5C87]"
                >
                  <Phone className="h-4 w-4 text-[#0A5C87]" />
                  Call
                </a>
                <a
                  href={config.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1 rounded-full border border-[#DFD8CE] bg-[#FAF8F5] px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:border-[#0A5C87] hover:text-[#0A5C87]"
                  aria-label="Visit Facebook Page"
                >
                  FB <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* =============================================================== */}
          {/* REGION 8: LOGO CERULEAN-TO-PERIWINKLE CLOSING CTA BANNER        */}
          {/* =============================================================== */}
          <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#0A5C87] via-[#135C92] to-[#3B6DC4] p-8 text-white shadow-lg shadow-[#0A5C87]/20 sm:flex-row sm:items-center sm:p-10">
            <div className="flex items-center gap-5">
              <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:flex">
                <CalendarCheck className="h-8 w-8 text-white" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl lg:text-4xl">
                  Ready to Love Your Smile?
                </h2>
                <p className="mt-1.5 text-base text-sky-100">
                  Schedule your appointment online today at The Tooth Clinic, Iligan
                  City.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection("book")}
              className="inline-flex min-h-[54px] shrink-0 items-center gap-2.5 rounded-full bg-white px-8 py-3.5 text-base font-bold text-[#0A5C87] shadow-sm transition-colors hover:bg-[#EAF2FA]"
            >
              Book Your Appointment
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      <PublicFooter config={config} />

      {/* Clinical Case Lightbox Modal */}
      {lightboxCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1929]/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxCase(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxCase(null)}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#0F172A] shadow-md hover:bg-white"
              aria-label="Close case preview"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="max-h-[68vh] overflow-hidden bg-slate-950">
              <img
                src={lightboxCase.src}
                alt={lightboxCase.title}
                className="mx-auto max-h-[68vh] w-full object-contain"
              />
            </div>
            <div className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0A5C87]">
                  {lightboxCase.category}
                </span>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  {lightboxCase.title}
                </h3>
                <p className="text-sm text-slate-600">{lightboxCase.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxCase(null);
                  scrollToSection("book");
                }}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#07476B]"
              >
                Book Assessment
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
