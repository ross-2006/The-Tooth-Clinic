"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Image as ImageIcon,
  Lock,
  LogOut,
  Menu,
  Phone,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  UserX,
  X,
} from "lucide-react";
import {
  AppointmentRow,
  AppointmentStatus,
  BlockedSlotRow,
  ClinicConfig,
  HeroSlide,
  STATUS_META,
  ServiceItem,
} from "@/lib/constants";
import {
  formatDateReadable,
  formatTime12h,
  formatTimeRange12h,
} from "@/lib/time";
import MonthlyCalendar from "./MonthlyCalendar";
import AdminSettingsTab from "./AdminSettingsTab";

interface DashboardPayload {
  todayISO: string;
  metrics: {
    pendingCount: number;
    todayConfirmedCount: number;
    completedTodayCount: number;
  };
  appointments: AppointmentRow[];
  services: ServiceItem[];
  blockedSlots: BlockedSlotRow[];
  config: ClinicConfig;
  heroSlides: HeroSlide[];
}

interface AdminPortalClientProps {
  initialAuthenticated: boolean;
}

type AdminTab = "queue" | "schedule" | "settings";

export default function AdminPortalClient({
  initialAuthenticated,
}: AdminPortalClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("queue");

  // Single Menu dropdown in header (prevents accidental sign-outs)
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Queue filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Receipt lightbox & Reschedule modal
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRow | null>(null);
  const [reschedDraft, setReschedDraft] = useState({
    appointment_date: "",
    start_time: "",
    service_id: 0,
    status: "RESCHEDULED" as AppointmentStatus,
    admin_notes: "",
  });
  const [savingResched, setSavingResched] = useState(false);

  // Schedule Calendar & Slot Blocker state
  const [selectedCalDate, setSelectedCalDate] = useState<string>("");
  const [calMonth, setCalMonth] = useState<string>("");
  const [blockForm, setBlockForm] = useState({
    block_date: "",
    start_time: "09:30",
    end_time: "16:30",
    reason: "Holiday / Clinic Closed",
    repeat_weeks: 1,
  });
  const [creatingBlock, setCreatingBlock] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ msg: string; tone: "ok" | "err" } | null>(null);

  const showToast = useCallback((msg: string, tone: "ok" | "err" = "ok") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) throw new Error("Failed to load dashboard.");
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
      setSelectedCalDate((prev) => prev || payload.todayISO);
      setCalMonth((prev) => prev || payload.todayISO.slice(0, 7));
      setBlockForm((prev) => ({
        ...prev,
        block_date: prev.block_date || payload.todayISO,
      }));
    } catch {
      showToast("Unable to refresh clinic data.", "err");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (authenticated) {
      void loadDashboard();
    }
  }, [authenticated, loadDashboard]);

  // Close dropdown menu on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const json = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !json.authenticated) {
        setAuthError(json.error || "Incorrect passcode.");
        return;
      }
      setPasscode("");
      setAuthenticated(true);
    } catch {
      setAuthError("Unable to sign in right now.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    setMenuOpen(false);
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  async function quickStatusUpdate(id: number, status: AppointmentStatus) {
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Update failed.");
      showToast(`Appointment marked as ${STATUS_META[status].label}.`);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed.", "err");
    }
  }

  function openReschedule(appt: AppointmentRow) {
    setRescheduleTarget(appt);
    setReschedDraft({
      appointment_date: appt.appointment_date,
      start_time: appt.start_time,
      service_id: appt.service_id ?? data?.services[0]?.id ?? 0,
      status: appt.status === "PENDING_APPROVAL" ? "CONFIRMED" : "RESCHEDULED",
      admin_notes: appt.admin_notes || "",
    });
  }

  async function submitReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setSavingResched(true);
    try {
      const res = await fetch(`/api/admin/appointments/${rescheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointment_date: reschedDraft.appointment_date,
          start_time: reschedDraft.start_time,
          service_id: reschedDraft.service_id || undefined,
          status: reschedDraft.status,
          admin_notes: reschedDraft.admin_notes,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Unable to reschedule.");
      setRescheduleTarget(null);
      showToast("Appointment schedule updated.");
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Reschedule failed.", "err");
    } finally {
      setSavingResched(false);
    }
  }

  async function handleCreateBlock(e: React.FormEvent) {
    e.preventDefault();
    setCreatingBlock(true);
    try {
      const res = await fetch("/api/admin/blocked-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blockForm),
      });
      const json = (await res.json()) as {
        blockedSlots?: BlockedSlotRow[];
        createdCount?: number;
        error?: string;
      };
      if (!res.ok || !json.blockedSlots) {
        throw new Error(json.error || "Unable to block slot.");
      }
      setData((prev) => (prev ? { ...prev, blockedSlots: json.blockedSlots! } : prev));
      showToast(
        json.createdCount && json.createdCount > 1
          ? `Blocked ${json.createdCount} weekly occurrences.`
          : "Time slot blocked."
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Block failed.", "err");
    } finally {
      setCreatingBlock(false);
    }
  }

  async function handleDeleteBlock(id: number) {
    try {
      const res = await fetch(`/api/admin/blocked-slots/${id}`, { method: "DELETE" });
      const json = (await res.json()) as {
        blockedSlots?: BlockedSlotRow[];
        error?: string;
      };
      if (!res.ok || !json.blockedSlots) {
        throw new Error(json.error || "Delete failed.");
      }
      setData((prev) => (prev ? { ...prev, blockedSlots: json.blockedSlots! } : prev));
      showToast("Blocked slot removed.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed.", "err");
    }
  }

  // Filtered appointments for Queue
  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.appointments.filter((appt) => {
      if (statusFilter === "PENDING") {
        if (appt.status !== "PENDING_APPROVAL" && appt.status !== "PENDING_DEPOSIT") {
          return false;
        }
      } else if (statusFilter !== "ALL" && appt.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        appt.reference_code.toLowerCase().includes(q) ||
        appt.patient_name.toLowerCase().includes(q) ||
        appt.patient_phone.toLowerCase().includes(q) ||
        appt.service_name.toLowerCase().includes(q)
      );
    });
  }, [data, statusFilter, searchQuery]);

  // Calendar summaries
  const { countsByDate, blocksByDate } = useMemo(() => {
    const counts: Record<string, number> = {};
    const blocks: Record<
      string,
      Array<{ startTime: string; endTime: string; reason: string }>
    > = {};
    if (data) {
      for (const a of data.appointments) {
        if (["CANCELLED", "EXPIRED", "NO_SHOW"].includes(a.status)) continue;
        counts[a.appointment_date] = (counts[a.appointment_date] || 0) + 1;
      }
      for (const b of data.blockedSlots) {
        if (!blocks[b.block_date]) blocks[b.block_date] = [];
        blocks[b.block_date].push({
          startTime: b.start_time,
          endTime: b.end_time,
          reason: b.reason,
        });
      }
    }
    return { countsByDate: counts, blocksByDate: blocks };
  }, [data]);

  const dayAppointments = useMemo(() => {
    if (!data || !selectedCalDate) return [];
    return data.appointments
      .filter((a) => a.appointment_date === selectedCalDate)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [data, selectedCalDate]);

  const dayBlocks = useMemo(() => {
    if (!data || !selectedCalDate) return [];
    return data.blockedSlots.filter((b) => b.block_date === selectedCalDate);
  }, [data, selectedCalDate]);

  // PASSCODE GATE
  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-soft sm:p-8">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 overflow-hidden rounded-xl border border-slate-200 bg-white p-0.5">
              <img
                src="/images/logo.jpg"
                alt="The Tooth Clinic"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F766E]">
                Staff Portal
              </span>
              <h1 className="font-display text-xl font-extrabold text-[#0F172A]">
                The Tooth Clinic Admin
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            Enter your clinic passcode to manage appointments, block holidays, and edit
            services or showcase photos.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Clinic Passcode
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  autoFocus
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] py-3 pl-10 pr-4 text-sm text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                />
              </div>
            </div>

            {authError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-[#0F172A] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-50"
            >
              {authLoading ? "Verifying..." : "Unlock Staff Portal"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-[#0F766E]"
            >
              ← Return to Public Clinic Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Admin Top Header — Single Menu Dropdown (prevents accidental sign-out) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 overflow-hidden rounded-xl border border-slate-200 bg-white p-0.5">
              <img
                src="/images/logo.jpg"
                alt="The Tooth Clinic"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <h1 className="font-display text-sm font-extrabold text-[#0F172A] sm:text-base">
                The Tooth Clinic · Admin
              </h1>
              <p className="text-[11px] text-slate-500">
                {data?.config.depositEnabled
                  ? `Mode B: ₱${data.config.depositAmount.toLocaleString()} Deposit Hold`
                  : "Mode A: Request Approval (No Upfront Fee)"}
              </p>
            </div>
          </div>

          {/* Single Header Menu Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-sm transition-colors hover:border-[#0F766E] hover:text-[#0F766E] sm:text-sm"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void loadDashboard();
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <RefreshCw className={`h-4 w-4 text-[#0F766E] ${loading ? "animate-spin" : ""}`} />
                  Refresh Data
                </button>
                <a
                  href="/api/admin/export?format=csv"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#0F766E]" />
                  Export CSV (Excel-Ready)
                </a>
                <a
                  href="/api/admin/export?format=json"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <FileJson className="h-4 w-4 text-[#0F766E]" />
                  Download JSON Backup
                </a>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <ExternalLink className="h-4 w-4 text-slate-400" />
                  Back to Website
                </Link>
                <div className="my-1.5 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Toast Banner */}
        {toast && (
          <div
            className={`mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold shadow-sm sm:text-sm ${
              toast.tone === "err"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-[#BFE3DC] bg-[#E6F4F1] text-[#0F766E]"
            }`}
          >
            <span>{toast.msg}</span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Metrics Row */}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Pending Requests
            </span>
            <p className="mt-2 font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">
              {data?.metrics.pendingCount ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Awaiting front-desk approval or deposit check
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              Today&apos;s Confirmed Patients
            </span>
            <p className="mt-2 font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">
              {data?.metrics.todayConfirmedCount ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {data ? formatDateReadable(data.todayISO) : "Loading..."}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Completed Today
            </span>
            <p className="mt-2 font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">
              {data?.metrics.completedTodayCount ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Finished chairside visits today</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: "queue" as const, label: "Today's Queue & Requests", icon: ClipboardList },
            { id: "schedule" as const, label: "Schedule & Slot Blocker", icon: Calendar },
            { id: "settings" as const, label: "Clinic Settings & Content", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? "bg-[#0F172A] text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-[#0F172A]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Today's Queue & Pending Requests */}
        {activeTab === "queue" && data && (
          <div className="space-y-4">
            {/* Search & Status Filters */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "ALL", label: "All" },
                  { key: "PENDING", label: "Pending" },
                  { key: "CONFIRMED", label: "Confirmed" },
                  { key: "RESCHEDULED", label: "Rescheduled" },
                  { key: "COMPLETED", label: "Completed" },
                  { key: "NO_SHOW", label: "No-Show" },
                  { key: "CANCELLED", label: "Cancelled" },
                  { key: "EXPIRED", label: "Expired" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStatusFilter(f.key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === f.key
                        ? "bg-[#0F766E] text-white"
                        : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, TTC-..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Appointment Queue Cards */}
            {filteredAppointments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No appointments match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAppointments.map((appt) => {
                  const meta = STATUS_META[appt.status];
                  const isToday = appt.appointment_date === data.todayISO;
                  return (
                    <div
                      key={appt.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        {/* Left Info */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-extrabold text-[#0F172A] tabular-nums">
                              {appt.reference_code}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {isToday && (
                              <span className="rounded-full bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white">
                                Today
                              </span>
                            )}
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {appt.patient_type === "NEW" ? "New Patient" : "Returning"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3 className="font-display text-base font-bold text-[#0F172A]">
                              {appt.patient_name}
                            </h3>
                            <a
                              href={`tel:${appt.patient_phone.replace(/\s+/g, "")}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline tabular-nums"
                            >
                              <Phone className="h-3 w-3" />
                              {appt.patient_phone}
                            </a>
                            {appt.patient_fb && (
                              <span className="text-xs text-slate-500">
                                FB: {appt.patient_fb}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span className="font-semibold text-[#0F172A]">
                              {appt.service_name}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-[#0F766E]">
                              <Clock className="h-3.5 w-3.5" />
                              {formatDateReadable(appt.appointment_date)} ·{" "}
                              {formatTimeRange12h(appt.start_time, appt.duration_minutes)}{" "}
                              (Est. {appt.duration_minutes}m + {appt.buffer_minutes}m buf)
                            </span>
                          </div>

                          {appt.concern_notes && (
                            <p className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs text-slate-600">
                              <span className="font-semibold text-slate-700">Concern: </span>
                              {appt.concern_notes}
                            </p>
                          )}

                          {(appt.payment_screenshot || appt.payment_ref_no) && (
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                              {appt.payment_ref_no && (
                                <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 tabular-nums">
                                  Payment Ref: {appt.payment_ref_no}
                                </span>
                              )}
                              {appt.payment_screenshot && (
                                <button
                                  type="button"
                                  onClick={() => setReceiptUrl(appt.payment_screenshot)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFE3DC] bg-[#E6F4F1] px-3 py-1 text-xs font-semibold text-[#0F766E] hover:bg-[#d4ede7]"
                                >
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  View Payment Receipt
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* One-Click Actions */}
                        <div className="flex flex-wrap items-center gap-2 lg:max-w-xs lg:justify-end">
                          {appt.status !== "CONFIRMED" && appt.status !== "COMPLETED" && (
                            <button
                              type="button"
                              onClick={() => void quickStatusUpdate(appt.id, "CONFIRMED")}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D5F59]"
                            >
                              <Check className="h-3.5 w-3.5" /> Confirm
                            </button>
                          )}
                          {appt.status !== "COMPLETED" && (
                            <button
                              type="button"
                              onClick={() => void quickStatusUpdate(appt.id, "COMPLETED")}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" />
                              Mark Completed
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openReschedule(appt)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#0F766E] hover:text-[#0F766E]"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            Reschedule
                          </button>
                          {appt.status !== "NO_SHOW" && appt.status !== "COMPLETED" && (
                            <button
                              type="button"
                              onClick={() => void quickStatusUpdate(appt.id, "NO_SHOW")}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:border-rose-200 hover:text-rose-600"
                            >
                              <UserX className="h-3.5 w-3.5" /> No-Show
                            </button>
                          )}
                          {appt.status !== "CANCELLED" && (
                            <button
                              type="button"
                              onClick={() => void quickStatusUpdate(appt.id, "CANCELLED")}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Schedule Calendar & Recurring Slot Blocker */}
        {activeTab === "schedule" && data && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <MonthlyCalendar
                selectedDate={selectedCalDate}
                viewMonth={calMonth}
                todayISO={data.todayISO}
                closedDay={data.config.closedDay}
                allowPastDates
                allowClosedDays
                countsByDate={countsByDate}
                blocksByDate={blocksByDate}
                onSelectDate={(d) => {
                  setSelectedCalDate(d);
                  setBlockForm((prev) => ({ ...prev, block_date: d }));
                }}
                onChangeMonth={(ym) => setCalMonth(ym)}
              />

              {/* Recurring Weekly Slot Blocker */}
              <form
                onSubmit={handleCreateBlock}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Block Schedule / Dentist Leave
                  </h3>
                  <p className="text-xs text-slate-500">
                    Block holidays, conferences, or recurring weekly holds in one click.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={blockForm.block_date}
                    onChange={(e) =>
                      setBlockForm({ ...blockForm, block_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      From
                    </label>
                    <input
                      type="time"
                      required
                      value={blockForm.start_time}
                      onChange={(e) =>
                        setBlockForm({ ...blockForm, start_time: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      To
                    </label>
                    <input
                      type="time"
                      required
                      value={blockForm.end_time}
                      onChange={(e) =>
                        setBlockForm({ ...blockForm, end_time: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Reason
                  </label>
                  <input
                    type="text"
                    required
                    value={blockForm.reason}
                    onChange={(e) =>
                      setBlockForm({ ...blockForm, reason: e.target.value })
                    }
                    placeholder="e.g., Holiday, Dentist Leave, Deep Sterilization"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Repeat Weekly
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { val: 1, label: "Just once" },
                      { val: 2, label: "2w" },
                      { val: 4, label: "4w" },
                      { val: 8, label: "8w" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() =>
                          setBlockForm({ ...blockForm, repeat_weeks: opt.val })
                        }
                        className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          blockForm.repeat_weeks === opt.val
                            ? "border-[#0F172A] bg-[#0F172A] text-white"
                            : "border-slate-200 bg-[#F8FAFC] text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingBlock}
                  className="w-full rounded-xl bg-[#0F172A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50"
                >
                  {creatingBlock ? "Blocking..." : "Apply Schedule Block"}
                </button>
              </form>
            </div>

            {/* Right: Selected Day Timeline + All Active Blocks */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Daily Schedule View
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                      {selectedCalDate ? formatDateReadable(selectedCalDate) : "Select Date"}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Hours: {formatTime12h(data.config.openTime)} –{" "}
                    {formatTime12h(data.config.closeTime)}
                  </span>
                </div>

                {data.config.lunchEnabled && (
                  <div className="mb-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-slate-600 tabular-nums">
                    Daily Lunch Block Active: {formatTime12h(data.config.lunchStart)} –{" "}
                    {formatTime12h(data.config.lunchEnd)}
                  </div>
                )}

                {dayBlocks.length > 0 && (
                  <div className="mb-4 space-y-2">
                    {dayBlocks.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                      >
                        <div className="tabular-nums">
                          <span className="font-bold">
                            {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)}
                          </span>{" "}
                          · {b.reason}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBlock(b.id)}
                          className="text-rose-600 hover:text-rose-800"
                          title="Remove block"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {dayAppointments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No patient appointments scheduled for this day.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {dayAppointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 tabular-nums">
                            <span className="font-display text-sm font-bold text-[#0F766E]">
                              {formatTimeRange12h(appt.start_time, appt.duration_minutes)}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                STATUS_META[appt.status].badgeClass
                              }`}
                            >
                              {STATUS_META[appt.status].label}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                            {appt.patient_name}{" "}
                            <span className="font-normal text-slate-500">
                              — {appt.service_name}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {appt.reference_code} · {appt.patient_phone}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openReschedule(appt)}
                          className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] sm:self-center"
                        >
                          Reschedule
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All Upcoming Blocked Slots */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="mb-3 font-display text-sm font-bold text-[#0F172A]">
                  All Scheduled Blocks ({data.blockedSlots.length})
                </h4>
                {data.blockedSlots.length === 0 ? (
                  <p className="text-xs text-slate-500">No active manual blocks.</p>
                ) : (
                  <div className="space-y-2">
                    {data.blockedSlots.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                      >
                        <div className="tabular-nums">
                          <span className="font-bold text-[#0F172A]">
                            {formatDateReadable(b.block_date)}
                          </span>{" "}
                          · {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)}
                          <span className="block text-slate-500">{b.reason}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBlock(b.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          title="Delete block"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Clinic Settings & Content */}
        {activeTab === "settings" && data && (
          <AdminSettingsTab
            config={data.config}
            services={data.services}
            heroSlides={data.heroSlides}
            onConfigUpdated={(next) =>
              setData((prev) => (prev ? { ...prev, config: next } : prev))
            }
            onServicesUpdated={(next) =>
              setData((prev) => (prev ? { ...prev, services: next } : prev))
            }
            onHeroUpdated={(next) =>
              setData((prev) => (prev ? { ...prev, heroSlides: next } : prev))
            }
            onToast={showToast}
          />
        )}
      </main>

      {/* Receipt Lightbox Modal */}
      {receiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-4 backdrop-blur-sm"
          onClick={() => setReceiptUrl(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-xl overflow-hidden rounded-3xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0F172A]">
                Payment Receipt Verification
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={receiptUrl}
                  download
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setReceiptUrl(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              src={receiptUrl}
              alt="Patient payment receipt"
              className="mx-auto max-h-[75vh] w-full rounded-xl object-contain bg-slate-50"
            />
          </div>
        </div>
      )}

      {/* Quick Reschedule Modal */}
      {rescheduleTarget && data && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-4 backdrop-blur-sm"
          onClick={() => setRescheduleTarget(null)}
        >
          <form
            onSubmit={submitReschedule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E] tabular-nums">
                  {rescheduleTarget.reference_code}
                </span>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Reschedule / Update Visit
                </h3>
                <p className="text-xs text-slate-500">{rescheduleTarget.patient_name}</p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Date (Sun – Fri)
                </label>
                <input
                  type="date"
                  required
                  value={reschedDraft.appointment_date}
                  onChange={(e) =>
                    setReschedDraft({ ...reschedDraft, appointment_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={reschedDraft.start_time}
                  onChange={(e) =>
                    setReschedDraft({ ...reschedDraft, start_time: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Procedure
              </label>
              <select
                value={reschedDraft.service_id}
                onChange={(e) =>
                  setReschedDraft({
                    ...reschedDraft,
                    service_id: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {data.services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.duration_minutes}m)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                value={reschedDraft.status}
                onChange={(e) =>
                  setReschedDraft({
                    ...reschedDraft,
                    status: e.target.value as AppointmentStatus,
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {(Object.keys(STATUS_META) as AppointmentStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Clinic Note (visible to patient on My Appointments)
              </label>
              <textarea
                rows={2}
                value={reschedDraft.admin_notes}
                onChange={(e) =>
                  setReschedDraft({ ...reschedDraft, admin_notes: e.target.value })
                }
                placeholder="e.g., Confirmed for 2:00 PM — please arrive 10 mins early."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingResched}
                className="rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50"
              >
                {savingResched ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
