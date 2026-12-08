"use client";

import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, softDeleteMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Activity } from "@/db/types";
import { formatThaiDate } from "@/domain/thaiDate";
import { ActivityModal } from "@/features/calendar/ActivityModal";
import { CompleteActivityModal } from "@/features/calendar/CompleteActivityModal";
import { ThaiMonthCalendar } from "@/features/calendar/ThaiMonthCalendar";

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [completingActivity, setCompletingActivity] = useState<Activity | null>(null);

  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const activities = useSafeLiveQuery(
    async () => (await db.activities.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const inventoryItems = useSafeLiveQuery(
    async () => (await db.inventoryItems.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const plotMap = new Map((plots ?? []).map((p) => [p.id, p.name]));
  const cycleMap = new Map((cycles ?? []).map((c) => [c.id, c.name]));
  const calMode = profile?.calendarMode ?? "BE";

  const displayedActivities = [...(activities ?? [])]
    .filter((a) => !selectedDate || a.plannedDate.slice(0, 10) === selectedDate)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            ปฏิทินรอบปลูก &amp; กิจกรรมในแปลง (พ.ศ.)
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            วางแผนงานล่วงหน้าจากเทมเพลตพืชไทย และกด &ldquo;ทำเสร็จแล้ว&rdquo; เพื่อตัดสต็อก-ลงต้นทุนทันที
          </p>
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="btn-field btn-primary">
          <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>เพิ่มกิจกรรม / ใช้เทมเพลต</span>
        </button>
      </div>

      <ThaiMonthCalendar
        year={year}
        month1To12={month}
        calendarMode={calMode}
        activities={activities ?? []}
        selectedDate={selectedDate}
        onChangeMonth={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
        onSelectDate={(iso) => setSelectedDate((prev) => (prev === iso ? null : iso))}
      />

      <div className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {selectedDate
              ? `รายการงานวันที่ ${formatThaiDate(selectedDate, calMode)}`
              : "แผนงานและบันทึกกิจกรรมทั้งหมด"}
          </h2>
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="btn-field btn-secondary h-8 min-h-0 px-3 text-xs"
            >
              แสดงทุกวัน
            </button>
          )}
        </div>

        {displayedActivities.length === 0 ? (
          <div className="flex flex-col items-center gap-4 p-6 text-center sm:p-8">
            <p className="text-base font-medium text-[var(--text-secondary)]">
              {selectedDate ? "ไม่มีกิจกรรมในวันที่เลือก" : "ยังไม่มีแผนงานหรือกิจกรรมในปฏิทิน"}
            </p>
            <button type="button" onClick={() => setAddOpen(true)} className="btn-field btn-primary">
              <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>เพิ่มกิจกรรม / ใช้เทมเพลต</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {displayedActivities.map((act) => (
              <div key={act.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                      {formatThaiDate(act.plannedDate, calMode)}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        act.status === "done"
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]"
                      }`}
                    >
                      {act.status === "done" ? "ทำเสร็จแล้ว" : "รอดำเนินการ"}
                    </span>
                  </div>
                  <div className="text-base font-medium text-[var(--text-primary)]">{act.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {plotMap.get(act.plotId) ?? "-"} · {cycleMap.get(act.cycleId) ?? "-"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {act.status !== "done" && (
                    <button
                      type="button"
                      onClick={() => setCompletingActivity(act)}
                      className="btn-field btn-primary !min-h-0 h-9 px-3 text-xs"
                    >
                      <CheckCircle2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                      <span>ทำเสร็จแล้ว</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => db.activities.put(softDeleteMeta(act))}
                    className="btn-field btn-danger !min-h-0 h-9 w-9 !rounded-full !p-0"
                    aria-label="ลบกิจกรรม"
                  >
                    <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ActivityModal open={addOpen} onClose={() => setAddOpen(false)} defaultDate={selectedDate ?? undefined} />
      <CompleteActivityModal
        open={Boolean(completingActivity)}
        onClose={() => setCompletingActivity(null)}
        activity={completingActivity}
        inventoryItems={inventoryItems ?? []}
      />
    </div>
  );
}
