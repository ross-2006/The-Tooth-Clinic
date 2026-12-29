"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Search } from "lucide-react";
import { AppointmentRow, ClinicConfig } from "@/lib/constants";
import ConfirmationPanel from "./ConfirmationPanel";

interface TrackClientProps {
  initialRef?: string;
  initialConfig: ClinicConfig;
}

export default function TrackClient({
  initialRef = "",
  initialConfig,
}: TrackClientProps) {
  const [refInput, setRefInput] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appointment, setAppointment] = useState<AppointmentRow | null>(null);
  const [config, setConfig] = useState<ClinicConfig>(initialConfig);

  const lookup = useCallback(async (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(cleaned)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        appointment?: AppointmentRow;
        config?: ClinicConfig;
        error?: string;
      };
      if (!res.ok || !data.appointment) {
        setAppointment(null);
        setErrorMsg(data.error || "Appointment not found.");
        return;
      }
      setAppointment(data.appointment);
      if (data.config) setConfig(data.config);
    } catch {
      setErrorMsg("Unable to look up your appointment right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRef) {
      void lookup(initialRef);
    }
  }, [initialRef, lookup]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookup(refInput);
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-[#E5DFD6] bg-white p-6 shadow-clinic sm:p-10">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0A5C87]">
          Patient Portal · My Appointments
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F172A] sm:text-4xl">
          Track Your Appointment Status
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
          Enter your reference code (e.g.,{" "}
          <span className="font-semibold text-[#0F172A] tabular-nums">TTC-26-1018</span>
          ) to view live confirmation status, updated schedules, or upload a deposit
          receipt.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value.toUpperCase())}
              placeholder="Enter Reference Code (e.g., TTC-26-1018)"
              className="w-full rounded-full border border-slate-300 bg-[#FAF8F5] py-3.5 pl-11 pr-5 font-display text-sm font-semibold uppercase tracking-wide text-[#0F172A] tabular-nums placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0A5C87] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A5C87]/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !refInput.trim()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0A5C87] px-7 py-3 text-sm font-semibold text-white clinic-transition hover:bg-[#07476B] disabled:opacity-50"
          >
            {loading ? "Checking..." : "Check Status"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>Demo sample codes:</span>
          {["TTC-26-1018", "TTC-26-1024", "TTC-26-1031"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setRefInput(sample);
                void lookup(sample);
              }}
              className="rounded-full border border-[#E5DFD6] bg-[#FAF8F5] px-3 py-1 font-medium text-slate-700 tabular-nums transition-colors hover:border-[#0A5C87] hover:text-[#0A5C87]"
            >
              {sample}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {appointment && (
        <ConfirmationPanel
          appointment={appointment}
          config={config}
          onUpdated={(updated) => setAppointment(updated)}
        />
      )}
    </div>
  );
}
