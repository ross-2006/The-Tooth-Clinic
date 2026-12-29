"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  AppointmentRow,
  ClinicConfig,
  CLINIC_STATIC,
  PatientType,
  SERVICE_CATEGORIES,
  ServiceCategory,
  ServiceItem,
  formatFullAddress,
} from "@/lib/constants";
import {
  formatDateReadable,
  formatDurationLabel,
  formatTime12h,
  formatTimeRange12h,
  generateOperatingSlots,
  getDayOfWeekISO,
  isValidDateISO,
  rangesOverlap,
  timeToMinutes,
} from "@/lib/time";
import MonthlyCalendar from "./MonthlyCalendar";
import ConfirmationPanel from "./ConfirmationPanel";

interface BusyInterval {
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  source: "BOOKED" | "PENDING" | "LUNCH" | "BLOCKED";
  reason?: string;
}

interface AvailabilityResponse {
  date: string;
  month: string;
  todayISO: string;
  nowMinutes: number;
  busyIntervals: BusyInterval[];
  monthSummary: {
    countsByDate: Record<string, number>;
    blocksByDate: Record<
      string,
      Array<{ startTime: string; endTime: string; reason: string }>
    >;
  };
}

interface BookingWizardProps {
  services: ServiceItem[];
  config: ClinicConfig;
  todayISO: string;
  defaultDateISO: string;
  preselectedServiceId: number | null;
  preselectedDate?: string | null;
  onClearPreselect?: () => void;
}

export default function BookingWizard({
  services,
  config,
  todayISO,
  defaultDateISO,
  preselectedServiceId,
  preselectedDate = null,
  onClearPreselect,
}: BookingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>(
    "Cosmetic Dentistry"
  );
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(
    services[0]?.id ?? null
  );

  const [selectedDate, setSelectedDate] = useState<string>(defaultDateISO);
  const [viewMonth, setViewMonth] = useState<string>(defaultDateISO.slice(0, 7));
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);

  // Patient details
  const [patientType, setPatientType] = useState<PatientType>("NEW");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientFb, setPatientFb] = useState("");
  const [concernNotes, setConcernNotes] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedAppt, setConfirmedAppt] = useState<AppointmentRow | null>(null);
  const [confirmedConfig, setConfirmedConfig] = useState<ClinicConfig>(config);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? services[0] ?? null,
    [services, selectedServiceId]
  );

  // React to preselection from Hero Appointment Finder Bar or Services Bento
  useEffect(() => {
    if (!preselectedServiceId && !preselectedDate) return;
    if (preselectedServiceId) {
      const svc = services.find((s) => s.id === preselectedServiceId);
      if (svc) {
        setActiveCategory(svc.category);
        setSelectedServiceId(svc.id);
      }
    }
    if (
      preselectedDate &&
      isValidDateISO(preselectedDate) &&
      preselectedDate >= todayISO &&
      getDayOfWeekISO(preselectedDate) !== config.closedDay
    ) {
      setSelectedDate(preselectedDate);
      setViewMonth(preselectedDate.slice(0, 7));
    }
    setSelectedTime(null);
    setConfirmedAppt(null);
    setStep(2);
    onClearPreselect?.();
  }, [
    preselectedServiceId,
    preselectedDate,
    services,
    todayISO,
    config.closedDay,
    onClearPreselect,
  ]);

  const fetchAvailability = useCallback(async (dateISO: string, monthStr: string) => {
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `/api/availability?date=${encodeURIComponent(dateISO)}&month=${encodeURIComponent(
          monthStr
        )}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as AvailabilityResponse;
        setAvailability(data);
      }
    } catch {
      // ignore transient network error
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void fetchAvailability(selectedDate, viewMonth);
  }, [selectedDate, viewMonth, fetchAvailability]);

  const operatingSlots = useMemo(
    () =>
      generateOperatingSlots(
        config.openTime,
        config.closeTime,
        CLINIC_STATIC.slotStepMinutes
      ),
    [config.openTime, config.closeTime]
  );

  const closeMinutes = useMemo(() => timeToMinutes(config.closeTime), [config.closeTime]);
  const totalBlockMinutes = selectedService
    ? selectedService.duration_minutes + selectedService.buffer_minutes
    : 60;

  const isClosedSelectedDate = getDayOfWeekISO(selectedDate) === config.closedDay;

  const slotStates = useMemo(() => {
    const busy = availability?.busyIntervals ?? [];
    const effToday = availability?.todayISO ?? todayISO;
    const nowMins = availability?.nowMinutes ?? 0;
    const selectedStartMins = selectedTime ? timeToMinutes(selectedTime) : null;

    return operatingSlots.map((slot) => {
      const startMins = timeToMinutes(slot);
      const slotEndMins = startMins + CLINIC_STATIC.slotStepMinutes;

      const overlappingBusy = busy.find((b) =>
        rangesOverlap(startMins, slotEndMins, b.startMinutes, b.endMinutes)
      );
      const isPast = selectedDate === effToday && startMins <= nowMins + 15;

      const inSelectedWindow =
        selectedStartMins !== null &&
        startMins > selectedStartMins &&
        startMins < selectedStartMins + totalBlockMinutes;

      if (selectedTime === slot) {
        return {
          slot,
          state: "SELECTED_START" as const,
          disabled: false,
          tooltip: "Selected appointment start time",
        };
      }

      if (inSelectedWindow && !overlappingBusy) {
        return {
          slot,
          state: "WINDOW" as const,
          disabled: false,
          tooltip: "Covered by your estimated appointment + sterilization window",
        };
      }

      if (overlappingBusy) {
        const label =
          overlappingBusy.source === "LUNCH"
            ? "Clinic lunch & sterilization break"
            : overlappingBusy.source === "BLOCKED"
            ? overlappingBusy.reason || "Unavailable — clinic schedule block"
            : "Booked / held slot";
        return {
          slot,
          state: "BLOCKED" as const,
          disabled: true,
          tooltip: label,
        };
      }

      if (isPast || isClosedSelectedDate) {
        return {
          slot,
          state: "PAST" as const,
          disabled: true,
          tooltip: isClosedSelectedDate
            ? "Clinic is closed on Saturdays"
            : "Time has passed",
        };
      }

      const requiredEnd = startMins + totalBlockMinutes;
      const fitsBeforeClose = requiredEnd <= closeMinutes;
      const overlapsLaterBusy = busy.some((b) =>
        rangesOverlap(startMins, requiredEnd, b.startMinutes, b.endMinutes)
      );

      if (!fitsBeforeClose || overlapsLaterBusy) {
        return {
          slot,
          state: "TOO_SHORT" as const,
          disabled: true,
          tooltip: `Open gap, but too short for ${
            selectedService?.name ?? "procedure"
          } (${totalBlockMinutes} mins incl. sterilization buffer)`,
        };
      }

      return {
        slot,
        state: "AVAILABLE" as const,
        disabled: false,
        tooltip: `Available — starts ${formatTime12h(slot)}`,
      };
    });
  }, [
    availability,
    closeMinutes,
    isClosedSelectedDate,
    operatingSlots,
    selectedDate,
    selectedService?.name,
    selectedTime,
    todayISO,
    totalBlockMinutes,
  ]);

  const categoryServices = useMemo(
    () => services.filter((s) => s.category === activeCategory),
    [services, activeCategory]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedService || !selectedTime) {
      setErrorMsg("Please select a procedure, date, and start time.");
      return;
    }
    if (!patientName.trim() || !patientPhone.trim()) {
      setErrorMsg("Please enter your full name and mobile number.");
      return;
    }
    if (!privacyConsent) {
      setErrorMsg(
        "Please check the RA 10173 Data Privacy consent box before submitting."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          appointmentDate: selectedDate,
          startTime: selectedTime,
          patientType,
          patientName: patientName.trim(),
          patientPhone: patientPhone.trim(),
          patientFb: patientFb.trim(),
          concernNotes: concernNotes.trim(),
          privacyConsent,
          website: honeypot,
        }),
      });

      const data = (await res.json()) as {
        appointment?: AppointmentRow;
        config?: ClinicConfig;
        error?: string;
      };

      if (!res.ok || !data.appointment) {
        throw new Error(data.error || "Unable to complete booking.");
      }

      setConfirmedAppt(data.appointment);
      if (data.config) setConfirmedConfig(data.config);
      void fetchAvailability(selectedDate, viewMonth);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to submit request.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetWizard() {
    setConfirmedAppt(null);
    setSelectedTime(null);
    setConcernNotes("");
    setPrivacyConsent(false);
    setErrorMsg(null);
    setStep(1);
  }

  if (confirmedAppt) {
    return (
      <ConfirmationPanel
        appointment={confirmedAppt}
        config={confirmedConfig}
        onUpdated={(updated) => setConfirmedAppt(updated)}
        showBookAnother
        onBookAnother={resetWizard}
      />
    );
  }

  const fullAddress = formatFullAddress(config);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      {/* LEFT RAIL: Deep Marine-Cerulean Clinical Visit Summary Slip */}
      <aside className="lg:sticky lg:top-24 lg:col-span-4">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-b from-[#0B2239] to-[#0E2E4D] p-6 text-white shadow-clinic">
          <div className="flex items-center justify-between border-b border-white/15 pb-4">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">
                Appointment Slip
              </span>
              <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                Your Visit Summary
              </h3>
            </div>
            <span className="rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
              {config.depositEnabled
                ? `₱${config.depositAmount.toLocaleString()} Deposit`
                : "No Upfront Fee"}
            </span>
          </div>

          <dl className="divide-y divide-white/10 text-sm">
            {/* Procedure */}
            <div className="py-4">
              <div className="flex items-center justify-between">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  01 · Procedure
                </dt>
                {step !== 1 && (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-semibold text-sky-300 hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
              {selectedService ? (
                <dd className="mt-1.5">
                  <p className="font-display font-bold text-white">
                    {selectedService.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {selectedService.category}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-sky-200">
                      <Clock className="h-3 w-3 text-sky-300" />
                      Est. {selectedService.duration_minutes} mins
                    </span>
                    <span className="text-slate-400">
                      +{selectedService.buffer_minutes}m sterilization
                    </span>
                  </div>
                </dd>
              ) : (
                <dd className="mt-1 text-xs text-slate-400">Not selected yet</dd>
              )}
            </div>

            {/* Date & Time */}
            <div className="py-4">
              <div className="flex items-center justify-between">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  02 · Date &amp; Time
                </dt>
                {step !== 2 && selectedService && (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-semibold text-sky-300 hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
              <dd className="mt-1.5 tabular-nums">
                <p className="font-semibold text-white">
                  {formatDateReadable(selectedDate)}
                </p>
                {selectedTime && selectedService ? (
                  <p className="mt-0.5 text-xs font-semibold text-sky-300">
                    {formatTimeRange12h(selectedTime, selectedService.duration_minutes)}{" "}
                    (Est.)
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-400">
                    Pick an available slot in Step 02
                  </p>
                )}
              </dd>
            </div>

            {/* Fee & Location */}
            <div className="space-y-2.5 py-4 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Treatment Fee</span>
                <span className="font-semibold text-white">
                  {selectedService?.price_label || "Upon assessment"}
                </span>
              </div>
              <div className="flex items-start gap-2 pt-1">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span className="leading-relaxed">{fullAddress}</span>
              </div>
            </div>
          </dl>

          <div className="mt-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-300">
            <span className="font-semibold text-sky-200">Hygiene Protocol:</span> Every
            scheduled visit automatically reserves chairside disinfection time between
            patients.
          </div>
        </div>
      </aside>

      {/* RIGHT CANVAS: 3-Stage Reception Desk */}
      <div className="rounded-3xl border border-[#E5DFD6] bg-white shadow-sm lg:col-span-8">
        {/* Hairline Stage Header */}
        <div className="grid grid-cols-3 border-b border-[#ECE7E0]">
          {[
            { num: 1 as const, code: "01", label: "Procedure" },
            { num: 2 as const, code: "02", label: "Date & Time" },
            { num: 3 as const, code: "03", label: "Patient Info" },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            const canClick =
              item.num === 1 ||
              (item.num === 2 && Boolean(selectedService)) ||
              (item.num === 3 && Boolean(selectedService && selectedTime));

            return (
              <button
                key={item.num}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && setStep(item.num)}
                className={`relative flex items-center justify-center gap-2 px-3 py-4 text-xs font-semibold transition-colors sm:text-sm ${
                  isCurrent
                    ? "text-[#0F172A]"
                    : isDone
                    ? "text-[#0A5C87] hover:bg-[#FAF8F5]"
                    : "text-slate-400"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                    isCurrent
                      ? "bg-[#0A5C87] text-white"
                      : isDone
                      ? "bg-[#EAF2FA] text-[#0A5C87]"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : item.code}
                </span>
                <span className="hidden sm:inline">{item.label}</span>
                {isCurrent && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0A5C87]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-8">
          {/* STAGE 01: Hairline Procedure Selector */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  Select Your Dental Procedure
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a clinical specialty below. Estimated duration and
                  sterilization buffer apply automatically.
                </p>
              </div>

              {/* Specialty Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {SERVICE_CATEGORIES.map((cat) => {
                  const count = services.filter((s) => s.category === cat).length;
                  if (count === 0) return null;
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                        active
                          ? "bg-[#0A5C87] text-white"
                          : "border border-[#E5DFD6] bg-[#FAF8F5] text-slate-600 hover:border-[#0A5C87]/50 hover:text-[#0F172A]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Clean Hairline Ledger List */}
              <div className="divide-y divide-slate-200/80 border-y border-slate-200/80">
                {categoryServices.map((svc) => {
                  const isSelected = selectedService?.id === svc.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(svc.id);
                        setSelectedTime(null);
                      }}
                      className={`group flex w-full flex-col justify-between gap-3 px-3 py-4 text-left transition-colors sm:flex-row sm:items-center sm:px-4 ${
                        isSelected ? "bg-[#EAF2FA]/75" : "hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-[#0A5C87] bg-[#0A5C87] text-white"
                              : "border-slate-300 bg-white group-hover:border-[#0A5C87]"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                        <div>
                          <span className="block font-display text-sm font-bold text-[#0F172A] sm:text-base">
                            {svc.name}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                            {svc.description}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 pl-8 text-xs tabular-nums sm:flex-col sm:items-end sm:gap-1 sm:pl-0">
                        <span className="font-semibold text-[#0A5C87]">
                          Est. {svc.duration_minutes} mins
                        </span>
                        <span className="text-slate-500">{svc.price_label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!selectedService}
                  onClick={() => setStep(2)}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-8 py-3.5 text-base font-bold text-white shadow-sm clinic-transition hover:bg-[#07476B] disabled:opacity-40"
                >
                  Choose Date &amp; Time
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 02: Calendar & Full-Day Operating Time Grid */}
          {step === 2 && selectedService && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Select Date &amp; Operating Time
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 tabular-nums">
                    Open Sunday – Friday, {formatTime12h(config.openTime)} –{" "}
                    {formatTime12h(config.closeTime)}. Closed Saturdays.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-[#FAF8F5]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>

              <div className="grid gap-6 xl:grid-cols-12">
                <div className="xl:col-span-6">
                  <MonthlyCalendar
                    selectedDate={selectedDate}
                    viewMonth={viewMonth}
                    todayISO={availability?.todayISO ?? todayISO}
                    closedDay={config.closedDay}
                    countsByDate={availability?.monthSummary.countsByDate}
                    blocksByDate={availability?.monthSummary.blocksByDate}
                    onSelectDate={(dateISO) => {
                      setSelectedDate(dateISO);
                      setSelectedTime(null);
                    }}
                    onChangeMonth={(ym) => setViewMonth(ym)}
                  />
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4 sm:p-5 xl:col-span-6">
                  <div>
                    <div className="mb-3.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          Available Slots
                        </span>
                        <h4 className="font-display text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatDateReadable(selectedDate)}
                        </h4>
                      </div>
                      {loadingSlots && (
                        <span className="text-xs font-medium text-[#0A5C87]">
                          Checking...
                        </span>
                      )}
                    </div>

                    {isClosedSelectedDate ? (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center text-sm text-rose-700">
                        The Tooth Clinic is closed on Saturdays. Please choose a Sunday
                        – Friday date.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {slotStates.map(({ slot, state, disabled, tooltip }) => {
                          let styleClass =
                            "border-slate-200 bg-white text-[#0F172A] hover:border-[#0A5C87] hover:bg-[#EAF2FA]/60";
                          if (state === "SELECTED_START") {
                            styleClass =
                              "border-[#0B2239] bg-[#0B2239] text-white ring-2 ring-[#0A5C87]/25";
                          } else if (state === "WINDOW") {
                            styleClass =
                              "border-[#0A5C87] bg-[#EAF2FA] text-[#0A5C87] font-semibold";
                          } else if (state === "TOO_SHORT") {
                            styleClass =
                              "border-dashed border-slate-300 bg-white/80 text-slate-400 cursor-not-allowed";
                          } else if (state === "BLOCKED") {
                            styleClass =
                              "border-rose-200 bg-rose-50/90 text-rose-400 line-through cursor-not-allowed";
                          } else if (state === "PAST") {
                            styleClass =
                              "border-slate-100 bg-slate-100/70 text-slate-300 cursor-not-allowed";
                          }

                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={disabled}
                              title={tooltip}
                              onClick={() => {
                                if (!disabled && state !== "WINDOW") {
                                  setSelectedTime(slot);
                                }
                              }}
                              className={`min-h-[44px] rounded-xl border px-2.5 py-2.5 text-center text-xs font-semibold tabular-nums transition-all ${styleClass}`}
                            >
                              {formatTime12h(slot)}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 4-State Color Legend */}
                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#E5DFD6] bg-white p-3 text-[11px] text-slate-600">
                      <div className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 shrink-0 rounded bg-[#0B2239]" />
                        <span>Selected Start</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 shrink-0 rounded border border-[#0A5C87] bg-[#EAF2FA]" />
                        <span>Appointment Window</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 shrink-0 rounded border border-dashed border-slate-400 bg-white" />
                        <span>Open (too short)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-rose-200 bg-rose-50 text-[9px] font-bold text-rose-400 line-through">
                          ×
                        </span>
                        <span>Booked / Lunch / Blocked</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <div className="text-xs text-slate-600 tabular-nums">
                  {selectedTime ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A5C87]">
                      <Calendar className="h-4 w-4" />
                      {formatDateReadable(selectedDate)} ·{" "}
                      {formatTimeRange12h(selectedTime, selectedService.duration_minutes)}{" "}
                      (Est. {formatDurationLabel(selectedService.duration_minutes)})
                    </span>
                  ) : (
                    <span>Choose an open start time from the grid to continue.</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!selectedTime}
                  onClick={() => setStep(3)}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-8 py-3.5 text-base font-bold text-white shadow-sm clinic-transition hover:bg-[#07476B] disabled:opacity-40"
                >
                  Continue to Patient Details
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 03: Patient Details & RA 10173 Consent */}
          {step === 3 && selectedService && selectedTime && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">
                    Patient Details
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Provide your contact details so our secretary can confirm your
                    appointment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-[#FAF8F5]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>

              {/* New vs. Returning Patient Segmented Control */}
              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Patient Status
                </label>
                <div className="inline-grid w-full grid-cols-2 gap-1.5 rounded-full border border-[#E5DFD6] bg-[#FAF8F5] p-1 sm:w-auto">
                  {(["NEW", "RETURNING"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPatientType(type)}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                        patientType === type
                          ? "bg-[#0A5C87] text-white"
                          : "text-slate-600 hover:text-[#0F172A]"
                      }`}
                    >
                      <UserCheck className="h-4 w-4" />
                      {type === "NEW" ? "New Patient" : "Returning Patient"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Invisible Honeypot Field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="clinic-website-field">Leave this field empty</label>
                <input
                  id="clinic-website-field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="patientName"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="patientName"
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g., Maria Clara Santos"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A5C87] focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patientPhone"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="patientPhone"
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="e.g., 0926 302 2780"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0F172A] tabular-nums placeholder:text-slate-400 focus:border-[#0A5C87] focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patientFb"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Facebook / Messenger Name
                  </label>
                  <input
                    id="patientFb"
                    type="text"
                    value={patientFb}
                    onChange={(e) => setPatientFb(e.target.value)}
                    placeholder="For fast Messenger updates"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A5C87] focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="concernNotes"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Brief Concern / Notes (Optional)
                  </label>
                  <textarea
                    id="concernNotes"
                    rows={3}
                    maxLength={500}
                    value={concernNotes}
                    onChange={(e) => setConcernNotes(e.target.value)}
                    placeholder="e.g., Interested in direct composite veneers or routine cleaning."
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A5C87] focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Please keep notes brief — full medical history and X-rays are never
                    collected online and will be reviewed privately in person with your
                    dentist.
                  </p>
                </div>
              </div>

              {/* Required RA 10173 Data Privacy Consent */}
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  required
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0A5C87] focus:ring-[#0A5C87]"
                />
                <span className="text-xs leading-relaxed text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0A5C87]" />
                    Data Privacy Consent (RA 10173):
                  </span>{" "}
                  I voluntarily consent to The Tooth Clinic collecting and processing my
                  name, mobile number, Messenger name, and brief appointment notes
                  solely for scheduling, confirmation, and clinic coordination under the
                  Philippine Data Privacy Act of 2012.
                </span>
              </label>

              {errorMsg && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-500">
                  {config.depositEnabled
                    ? `Slot held for ${config.depositHoldHours} hours pending ₱${config.depositAmount.toLocaleString()} deposit.`
                    : "No upfront fee required — our secretary will confirm your slot."}
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-9 py-3.5 text-base font-bold text-white shadow-sm clinic-transition hover:bg-[#07476B] disabled:opacity-50"
                >
                  {submitting
                    ? "Submitting Request..."
                    : config.depositEnabled
                    ? `Reserve Slot (₱${config.depositAmount.toLocaleString()} Deposit)`
                    : "Submit Appointment Request"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
