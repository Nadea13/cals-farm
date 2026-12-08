"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Activity } from "@/db/types";
import { formatThaiMonthYear } from "@/domain/thaiDate";

interface ThaiMonthCalendarProps {
  year: number;
  month1To12: number;
  calendarMode: "BE" | "CE";
  activities: Activity[];
  selectedDate: string | null;
  onChangeMonth: (year: number, month1To12: number) => void;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS_TH = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

export function ThaiMonthCalendar({
  year,
  month1To12,
  calendarMode,
  activities,
  selectedDate,
  onChangeMonth,
  onSelectDate,
}: ThaiMonthCalendarProps) {
  const firstDayOfMonth = new Date(year, month1To12 - 1, 1);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month1To12, 0).getDate();

  const actByDate = new Map<string, Activity[]>();
  for (const act of activities) {
    const d = act.plannedDate.slice(0, 10);
    const list = actByDate.get(d) ?? [];
    list.push(act);
    actByDate.set(d, list);
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < startDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prevMonth = () => {
    if (month1To12 === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month1To12 - 1);
  };

  const nextMonth = () => {
    if (month1To12 === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month1To12 + 1);
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-3.5 sm:px-6 sm:py-4">
        <button
          type="button"
          onClick={prevMonth}
          className="btn-field btn-ghost h-10 w-10 min-h-0 shrink-0 p-0"
          aria-label="เดือนก่อนหน้า"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 className="text-base font-semibold sm:text-lg">
          {formatThaiMonthYear(year, month1To12, calendarMode)}
        </h2>
        <button
          type="button"
          onClick={nextMonth}
          className="btn-field btn-ghost h-10 w-10 min-h-0 shrink-0 p-0"
          aria-label="เดือนถัดไป"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-raised)] text-center text-xs font-bold text-[var(--text-secondary)]">
        {WEEKDAYS_TH.map((w) => (
          <div key={w} className="py-2">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-[var(--bg-raised)]">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="min-h-[64px] bg-[var(--bg-raised)]" />;
          }
          const iso = `${year}-${String(month1To12).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayActs = actByDate.get(iso) ?? [];
          const isSelected = selectedDate === iso;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              className={`flex min-h-[68px] flex-col items-start justify-between p-1.5 text-left transition ${
                isSelected ? "bg-[var(--accent-soft)] ring-2 ring-inset ring-[var(--accent)]" : "bg-[var(--bg-card)] hover:bg-[var(--bg-raised)]"
              }`}
            >
              <span className="text-xs font-bold text-[var(--text-primary)]">{day}</span>
              <div className="flex w-full flex-col gap-0.5">
                {dayActs.slice(0, 2).map((a) => (
                  <span
                    key={a.id}
                    className={`truncate rounded px-1 py-0.5 text-[10px] font-bold ${
                      a.status === "done"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]"
                    }`}
                  >
                    {a.title}
                  </span>
                ))}
                {dayActs.length > 2 && (
                  <span className="text-[10px] font-bold text-[var(--accent)]">+{dayActs.length - 2} งาน</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
