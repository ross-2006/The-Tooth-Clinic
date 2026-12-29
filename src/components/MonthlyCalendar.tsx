"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface MonthlyCalendarProps {
  selectedDate: string;
  viewMonth: string; // YYYY-MM
  todayISO: string;
  closedDay?: number; // 6 = Saturday
  allowPastDates?: boolean;
  allowClosedDays?: boolean;
  countsByDate?: Record<string, number>;
  blocksByDate?: Record<string, Array<{ startTime: string; endTime: string; reason: string }>>;
  onSelectDate: (dateISO: string) => void;
  onChangeMonth: (yearMonth: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getMonthParts(yearMonth: string) {
  const [y, m] = yearMonth.split("-").map(Number);
  return { year: y, month: m };
}

function shiftMonth(yearMonth: string, delta: number): string {
  const { year, month } = getMonthParts(yearMonth);
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function MonthlyCalendar({
  selectedDate,
  viewMonth,
  todayISO,
  closedDay = 6,
  allowPastDates = false,
  allowClosedDays = false,
  countsByDate = {},
  blocksByDate = {},
  onSelectDate,
  onChangeMonth,
}: MonthlyCalendarProps) {
  const { year, month } = getMonthParts(viewMonth);
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const startWeekday = firstOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(firstOfMonth);

  const cells: Array<{ dateISO: string; dayNum: number; weekday: number } | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateISO = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(
      2,
      "0"
    )}`;
    const weekday = (startWeekday + d - 1) % 7;
    cells.push({ dateISO, dayNum: d, weekday });
  }

  return (
    <div className="rounded-2xl border border-[#E5DFD6] bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonth(viewMonth, -1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-[#0A5C87] hover:text-[#0A5C87]"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h4 className="font-display text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
          {monthLabel}
        </h4>
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonth(viewMonth, 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-[#0A5C87] hover:text-[#0A5C87]"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day, idx) => (
          <div
            key={day}
            className={`py-1 text-[11px] font-semibold uppercase tracking-wider ${
              idx === closedDay ? "text-rose-400" : "text-slate-400"
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-11" />;
          }

          const isPast = !allowPastDates && cell.dateISO < todayISO;
          const isClosed = cell.weekday === closedDay;
          const isDisabled = isPast || (!allowClosedDays && isClosed);
          const isSelected = cell.dateISO === selectedDate;
          const isToday = cell.dateISO === todayISO;
          const apptCount = countsByDate[cell.dateISO] || 0;
          const hasBlocks = (blocksByDate[cell.dateISO]?.length || 0) > 0;

          return (
            <button
              key={cell.dateISO}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectDate(cell.dateISO)}
              title={
                isClosed
                  ? "Closed on Saturdays"
                  : isPast
                  ? "Past date"
                  : `${cell.dateISO}${apptCount > 0 ? ` · ${apptCount} scheduled` : ""}`
              }
              className={`relative flex h-11 flex-col items-center justify-center rounded-xl text-sm font-medium tabular-nums transition-all ${
                isSelected
                  ? "bg-[#0A5C87] text-white shadow-sm"
                  : isClosed && !allowClosedDays
                  ? "cursor-not-allowed bg-[#FAF8F5] text-slate-300"
                  : isPast
                  ? "cursor-not-allowed text-slate-300"
                  : isToday
                  ? "border border-[#0A5C87] bg-[#EAF2FA] text-[#0A5C87] hover:bg-[#dcebfa]"
                  : "border border-transparent text-slate-700 hover:border-[#C5DBF0] hover:bg-[#FAF8F5]"
              }`}
            >
              <span>{cell.dayNum}</span>
              {isClosed && !isSelected && (
                <span className="text-[8px] font-semibold uppercase leading-none text-rose-400/80">
                  Off
                </span>
              )}
              {!isClosed && (apptCount > 0 || hasBlocks) && (
                <span className="mt-0.5 flex items-center gap-0.5">
                  {apptCount > 0 && (
                    <span
                      className={`h-1 w-1 rounded-full ${
                        isSelected ? "bg-[#EAF2FA]" : "bg-[#0A5C87]"
                      }`}
                    />
                  )}
                  {hasBlocks && (
                    <span
                      className={`h-1 w-1 rounded-full ${
                        isSelected ? "bg-rose-300" : "bg-rose-400"
                      }`}
                    />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0A5C87]" /> Scheduled visits
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Blocked window
        </span>
        <span className="font-semibold text-rose-500">Saturday Closed</span>
      </div>
    </div>
  );
}
