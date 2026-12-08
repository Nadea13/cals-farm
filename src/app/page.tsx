"use client";

import { Calculator, FileText, Plus } from "lucide-react";
import Link from "next/link";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import {
  calculateCycleMetrics,
  calculateFarmSummary,
  calculateOverheadAllocation,
} from "@/domain/costing";
import { isDebtDueSoon } from "@/domain/debtMath";
import { formatBaht } from "@/domain/money";
import { formatThaiDate, getTodayIso } from "@/domain/thaiDate";
import { CostBreakdownChart } from "@/features/dashboard/CostBreakdownChart";
import { CycleComparisonTable } from "@/features/dashboard/CycleComparisonTable";
import { FarmAerialMapHero } from "@/features/dashboard/FarmAerialMapHero";
import { FarmSummaryCards } from "@/features/dashboard/FarmSummaryCards";

export default function DashboardPage() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const debts = useSafeLiveQuery(async () => (await db.debts.toArray()).filter(isNotDeleted), [], []);
  const inventoryItems = useSafeLiveQuery(
    async () => (await db.inventoryItems.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const activities = useSafeLiveQuery(
    async () => (await db.activities.toArray()).filter((a) => isNotDeleted(a) && a.status === "planned"),
    [],
    []
  );

  const overheadMethod = profile?.overheadAllocationMethod ?? "area";
  const summary = calculateFarmSummary(
    plots ?? [],
    cycles ?? [],
    transactions ?? [],
    debts ?? [],
    overheadMethod
  );

  const overheadByPlot = calculateOverheadAllocation(
    summary.totalFarmOverhead,
    plots ?? [],
    overheadMethod
  );

  const plotMap = new Map((plots ?? []).map((p) => [p.id, p]));
  const activeCycleCountByPlot = new Map<string, number>();
  for (const c of cycles ?? []) {
    if (c.status !== "closed") {
      activeCycleCountByPlot.set(c.plotId, (activeCycleCountByPlot.get(c.plotId) ?? 0) + 1);
    }
  }

  const comparisonRows = [...(cycles ?? [])]
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .map((cycle) => {
      const plot = plotMap.get(cycle.plotId);
      const activeCount = activeCycleCountByPlot.get(cycle.plotId) || 1;
      const alloc = cycle.status === "closed" ? 0 : (overheadByPlot[cycle.plotId] ?? 0) / activeCount;
      return {
        cycle,
        plot,
        metrics: calculateCycleMetrics(cycle, plot, transactions ?? [], alloc),
      };
    });

  const todayIso = getTodayIso();
  const dueSoonDebts = (debts ?? []).filter((d) => isDebtDueSoon(d, todayIso, 30));
  const lowStockItems = (inventoryItems ?? []).filter((i) => i.currentQty <= i.reorderLevel);
  const upcomingActivities = [...(activities ?? [])]
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
    .slice(0, 4);

  return (
    <div className="space-y-4 sm:space-y-6">
      <FarmAerialMapHero
        farmName={profile?.farmName}
        province={profile?.province}
        latitude={profile?.latitude}
        longitude={profile?.longitude}
        plots={plots ?? []}
        cycles={cycles ?? []}
        transactions={transactions ?? []}
        overheadByPlot={overheadByPlot}
        upcomingActivity={upcomingActivities[0]}
        calendarMode={profile?.calendarMode ?? "BE"}
      />

      <FarmSummaryCards summary={summary} />

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CostBreakdownChart items={summary.categoryBreakdown} />
        </div>

        <div className="surface-card flex flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-6 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                รายการที่ต้องติดตาม
              </h2>
              <Link href="/calendar" className="text-xs font-medium text-[var(--accent)] hover:underline">
                ปฏิทินทั้งหมด
              </Link>
            </div>

            {(dueSoonDebts.length > 0 || lowStockItems.length > 0) && (
              <div className="space-y-2 border-b border-[var(--border-hairline)] pb-3">
                {dueSoonDebts.length > 0 && (
                  <Link
                    href="/ledger?tab=debts"
                    className="flex items-start justify-between gap-2 rounded-lg bg-[var(--semantic-negative-soft)] px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 font-medium text-[var(--semantic-negative)]">
                      <span className="status-dot bg-[var(--semantic-negative)]" aria-hidden="true" />
                      <span>หนี้ใกล้ครบกำหนด ({dueSoonDebts.length})</span>
                    </div>
                    <span className="font-mono-num text-[var(--text-primary)]">
                      {formatBaht(dueSoonDebts[0].remainingPrincipal)} บ.
                    </span>
                  </Link>
                )}

                {lowStockItems.length > 0 && (
                  <Link
                    href="/inventory"
                    className="flex items-start justify-between gap-2 rounded-lg bg-[var(--semantic-warning-soft)] px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 font-medium text-[var(--semantic-warning)]">
                      <span className="status-dot bg-[var(--semantic-warning)]" aria-hidden="true" />
                      <span>ปุ๋ย/ยาใกล้หมด ({lowStockItems.length})</span>
                    </div>
                    <span className="truncate text-[var(--text-secondary)]">
                      {lowStockItems[0].name}
                    </span>
                  </Link>
                )}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-muted)]">กิจกรรมถัดไปตามแผน</div>
              {upcomingActivities.length === 0 ? (
                <p className="rounded-lg bg-[var(--bg-raised)] p-3 text-xs text-[var(--text-muted)]">
                  ยังไม่มีกิจกรรมที่วางแผนไว้
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {upcomingActivities.map((act) => (
                    <Link
                      key={act.id}
                      href="/calendar"
                      className="flex items-start justify-between gap-3 py-2.5 text-xs transition-colors hover:text-[var(--accent)]"
                    >
                      <span className="font-medium text-[var(--text-primary)]">{act.title}</span>
                      <span className="font-mono-num shrink-0 text-[var(--text-muted)]">
                        {formatThaiDate(act.plannedDate, profile?.calendarMode ?? "BE")}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-4">
            <Link href="/ledger" className="btn-field btn-primary flex-1 text-xs">
              <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>จดบัญชี</span>
            </Link>
            <Link href="/calculators" className="btn-field btn-secondary flex-1 text-xs">
              <Calculator aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>คำนวณ</span>
            </Link>
            <Link
              href="/reports/print"
              className="btn-field btn-ghost w-full text-xs"
            >
              <FileText aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>พิมพ์รายงานสรุป ธ.ก.ส.</span>
            </Link>
          </div>
        </div>
      </div>

      <CycleComparisonTable rows={comparisonRows} />
    </div>
  );
}
