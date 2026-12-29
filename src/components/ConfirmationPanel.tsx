"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Send,
  Upload,
} from "lucide-react";
import {
  AppointmentRow,
  ClinicConfig,
  CLINIC_STATIC,
  STATUS_META,
  formatFullAddress,
} from "@/lib/constants";
import { compressImageFile } from "@/lib/client-image";
import {
  formatDateReadable,
  formatDurationLabel,
  formatTimeRange12h,
} from "@/lib/time";

interface ConfirmationPanelProps {
  appointment: AppointmentRow;
  config: ClinicConfig;
  onUpdated?: (updated: AppointmentRow) => void;
  showBookAnother?: boolean;
  onBookAnother?: () => void;
}

function formatCountdown(deadlineISO: string | null, nowMs: number): string | null {
  if (!deadlineISO) return null;
  const diff = new Date(deadlineISO).getTime() - nowMs;
  if (diff <= 0) return "00:00:00";
  const totalSeconds = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")}`;
}

export default function ConfirmationPanel({
  appointment,
  config,
  onUpdated,
  showBookAnother = false,
  onBookAnother,
}: ConfirmationPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paymentRefNo, setPaymentRefNo] = useState(appointment.payment_ref_no || "");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (appointment.status !== "PENDING_DEPOSIT" || !appointment.payment_deadline) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [appointment.status, appointment.payment_deadline]);

  const meta = STATUS_META[appointment.status];
  const timeRange = formatTimeRange12h(
    appointment.start_time,
    appointment.duration_minutes
  );
  const dateReadable = formatDateReadable(appointment.appointment_date);
  const fullAddress = formatFullAddress(config);
  const countdown = formatCountdown(appointment.payment_deadline, nowMs);

  const summaryMessage = [
    `Hello The Tooth Clinic!`,
    `Reference: ${appointment.reference_code}`,
    `Patient: ${appointment.patient_name} (${
      appointment.patient_type === "NEW" ? "New Patient" : "Returning Patient"
    })`,
    `Procedure: ${appointment.service_name}`,
    `Requested Schedule: ${dateReadable} · ${timeRange} (Est.)`,
    `Mobile: ${appointment.patient_phone}`,
    appointment.payment_ref_no ? `Payment Ref: ${appointment.payment_ref_no}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const smsHref = `sms:${CLINIC_STATIC.mobileRaw}?body=${encodeURIComponent(
    summaryMessage
  )}`;

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleMessengerClick() {
    await handleCopy("messenger", summaryMessage);
    window.open(CLINIC_STATIC.messengerUrl, "_blank", "noopener,noreferrer");
  }

  async function handleReceiptSubmit(file: File | null) {
    setUploadError(null);
    setUploadMsg(null);
    setUploading(true);
    try {
      const formData = new FormData();
      if (paymentRefNo.trim()) {
        formData.append("paymentRefNo", paymentRefNo.trim());
      }
      if (file) {
        const compressed = await compressImageFile(file, {
          maxDimension: 1280,
          quality: 0.82,
          preservePng: false,
        });
        formData.append("file", compressed);
      }

      const res = await fetch(
        `/api/appointments/${encodeURIComponent(appointment.reference_code)}/receipt`,
        {
          method: "POST",
          body: formData,
        }
      );
      const data = (await res.json()) as {
        appointment?: AppointmentRow;
        error?: string;
      };
      if (!res.ok || !data.appointment) {
        throw new Error(data.error || "Upload failed.");
      }
      setUploadMsg("Payment details saved. Our clinic secretary will verify shortly.");
      onUpdated?.(data.appointment);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const isDepositFlow =
    appointment.status === "PENDING_DEPOSIT" ||
    (appointment.deposit_required && appointment.deposit_amount > 0);

  return (
    <div className="space-y-6">
      {/* Main Clinical Appointment Slip */}
      <div className="overflow-hidden rounded-3xl border border-[#E5DFD6] bg-white shadow-clinic">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFD6] bg-[#FAF8F5] p-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {meta.label}
              </span>
              <span className="rounded-full border border-[#DFD8CE] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
                {appointment.patient_type === "NEW"
                  ? "New Patient"
                  : "Returning Patient"}
              </span>
            </div>
            <h3 className="font-display text-xl font-bold text-[#0F172A] sm:text-2xl">
              {appointment.status === "PENDING_APPROVAL"
                ? "Appointment Request Logged"
                : appointment.status === "PENDING_DEPOSIT"
                ? "Reservation Hold Active"
                : `Appointment ${meta.label}`}
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              {meta.description}
            </p>
          </div>

          {/* Reference Code Stub */}
          <div className="shrink-0 rounded-2xl border border-[#E5DFD6] bg-white px-5 py-3.5 text-left sm:text-right">
            <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Reference Code
            </span>
            <div className="mt-1 flex items-center gap-2 sm:justify-end">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] tabular-nums">
                {appointment.reference_code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy("ref", appointment.reference_code)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-[#0A5C87] hover:text-[#0A5C87]"
                title="Copy reference code"
              >
                {copiedKey === "ref" ? (
                  <Check className="h-3.5 w-3.5 text-[#0A5C87]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Hairline Detail Ledger */}
        <div className="grid divide-y divide-slate-100 p-6 sm:grid-cols-2 sm:gap-6 sm:divide-y-0 lg:grid-cols-4">
          <div className="pb-4 sm:pb-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Procedure
            </span>
            <p className="mt-1.5 font-display text-sm font-bold text-[#0F172A]">
              {appointment.service_name}
            </p>
            <p className="text-xs text-slate-500">{appointment.service_category}</p>
          </div>
          <div className="py-4 tabular-nums sm:py-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Estimated Schedule
            </span>
            <p className="mt-1.5 text-sm font-bold text-[#0F172A]">{dateReadable}</p>
            <p className="text-xs font-semibold text-[#0A5C87]">
              {timeRange} · Est. {formatDurationLabel(appointment.duration_minutes)}
            </p>
          </div>
          <div className="py-4 sm:py-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Patient
            </span>
            <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
              {appointment.patient_name}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {appointment.patient_phone}
            </p>
          </div>
          <div className="pt-4 sm:pt-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Fee Policy
            </span>
            <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
              {appointment.price_label}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {appointment.deposit_required
                ? `Deposit: ₱${appointment.deposit_amount.toLocaleString()}`
                : "No upfront booking fee"}
            </p>
          </div>
        </div>

        {appointment.admin_notes && (
          <div className="mx-6 mb-6 rounded-xl border border-[#C5DBF0] bg-[#EAF2FA] px-4 py-3 text-sm text-[#0F172A]">
            <span className="font-semibold text-[#0A5C87]">Clinic Note: </span>
            {appointment.admin_notes}
          </div>
        )}
      </div>

      {/* Mode B: Reservation Deposit Panel */}
      {isDepositFlow && appointment.status === "PENDING_DEPOSIT" && (
        <div className="rounded-3xl border border-amber-200 bg-white p-6">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700">
                <Clock className="h-3.5 w-3.5" />
                4-Hour Reservation Hold
              </span>
              <h4 className="mt-0.5 font-display text-lg font-bold text-[#0F172A] tabular-nums">
                Reservation Deposit: ₱{appointment.deposit_amount.toLocaleString()}
              </h4>
            </div>
            {countdown && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-center">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                  Time Remaining
                </span>
                <span className="font-display text-lg font-extrabold text-amber-900 tabular-nums">
                  {countdown}
                </span>
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {/* GCash */}
            <div className="rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                  GCash Transfer
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy("gcash", config.gcashAccountNumber)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-[#0A5C87] hover:text-[#0A5C87]"
                >
                  {copiedKey === "gcash" ? (
                    <>
                      <Check className="h-3 w-3 text-[#0A5C87]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy #
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 font-display text-base font-bold text-[#0F172A] tabular-nums">
                {config.gcashAccountNumber}
              </p>
              <p className="text-xs text-slate-500">{config.gcashAccountName}</p>
              <div className="mt-3 flex h-44 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white p-2">
                {config.gcashQrUrl ? (
                  <img
                    src={config.gcashQrUrl}
                    alt="GCash QR Code"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center text-xs text-slate-400">
                    <QrCode className="mx-auto mb-1.5 h-8 w-8 text-slate-300" />
                    GCash QR code can be uploaded in Staff Portal
                  </div>
                )}
              </div>
            </div>

            {/* BDO */}
            <div className="rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                  BDO Bank Transfer
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy("bdo", config.bdoAccountNumber)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-[#0A5C87] hover:text-[#0A5C87]"
                >
                  {copiedKey === "bdo" ? (
                    <>
                      <Check className="h-3 w-3 text-[#0A5C87]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy #
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 font-display text-base font-bold text-[#0F172A] tabular-nums">
                {config.bdoAccountNumber}
              </p>
              <p className="text-xs text-slate-500">{config.bdoAccountName}</p>
              <div className="mt-3 flex h-44 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white p-2">
                {config.bdoQrUrl ? (
                  <img
                    src={config.bdoQrUrl}
                    alt="BDO QR Code"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center text-xs text-slate-400">
                    <QrCode className="mx-auto mb-1.5 h-8 w-8 text-slate-300" />
                    BDO QR code can be uploaded in Staff Portal
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Direct Compressed Receipt Upload */}
          <div className="mt-5 rounded-2xl border border-[#E5DFD6] bg-[#FAF8F5] p-4">
            <h5 className="text-sm font-semibold text-[#0F172A]">
              Attach Payment Receipt
            </h5>
            <p className="mt-0.5 text-xs text-slate-500">
              Screenshots are compressed automatically on your device for quick upload.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={paymentRefNo}
                onChange={(e) => setPaymentRefNo(e.target.value)}
                placeholder="Optional Payment Ref # (e.g., GCash Ref)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A5C87] focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#07476B]">
                <Upload className="h-4 w-4" />
                {uploading ? "Compressing & Uploading..." : "Upload Receipt Image"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null;
                    if (selected) void handleReceiptSubmit(selected);
                  }}
                />
              </label>
            </div>
            {paymentRefNo.trim() && !uploading && (
              <button
                type="button"
                onClick={() => void handleReceiptSubmit(null)}
                className="mt-2 text-xs font-semibold text-[#0A5C87] hover:underline"
              >
                Save reference number only
              </button>
            )}
            {uploadMsg && (
              <p className="mt-2 text-xs font-medium text-[#0A5C87]">{uploadMsg}</p>
            )}
            {uploadError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{uploadError}</p>
            )}
            {appointment.payment_screenshot && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                <img
                  src={appointment.payment_screenshot}
                  alt="Uploaded payment receipt"
                  className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                />
                <div className="text-xs">
                  <p className="flex items-center gap-1 font-semibold text-[#0F172A]">
                    <ImageIcon className="h-3.5 w-3.5 text-[#0A5C87]" />
                    Receipt attached
                  </p>
                  {appointment.payment_ref_no && (
                    <p className="text-slate-500 tabular-nums">
                      Ref #: {appointment.payment_ref_no}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Concierge Messenger & SMS Strip */}
      <div className="rounded-3xl border border-[#E5DFD6] bg-[#F3EEE7] p-6">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="space-y-2 md:col-span-7">
            <h4 className="font-display text-base font-bold text-[#0F172A]">
              Fast-Track Confirmation with Our Secretary
            </h4>
            <p className="text-xs leading-relaxed text-slate-600">
              Send your pre-filled reference code straight to our front desk on
              Messenger or SMS.
            </p>
            <div className="space-y-1 pt-1 text-xs text-slate-600 tabular-nums">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#0A5C87]" />
                {fullAddress}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#0A5C87]" />
                Mobile: {config.mobile} · Landline: {config.landline}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 md:col-span-5">
            <button
              type="button"
              onClick={() => void handleMessengerClick()}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-5 py-3 text-xs font-semibold text-white clinic-transition hover:bg-[#07476B] sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              {copiedKey === "messenger"
                ? "Summary Copied — Opening Messenger"
                : "Send via Messenger"}
            </button>
            <a
              href={smsHref}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#D8D0C5] bg-white px-5 py-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0A5C87] hover:text-[#0A5C87] tabular-nums sm:text-sm"
            >
              <Send className="h-4 w-4" />
              Send via SMS ({config.mobile})
            </a>
            <div className="flex items-center justify-between px-1 pt-1 text-xs">
              <Link
                href={`/track?ref=${encodeURIComponent(appointment.reference_code)}`}
                className="font-semibold text-[#0A5C87] hover:underline"
              >
                Open My Appointments →
              </Link>
              {showBookAnother && onBookAnother && (
                <button
                  type="button"
                  onClick={onBookAnother}
                  className="font-medium text-slate-600 hover:text-[#0F172A]"
                >
                  Book Another
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
