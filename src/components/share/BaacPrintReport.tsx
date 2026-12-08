"use client";

import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { CalsFarmWordmark } from "@/components/ui/CalsFarmWordmark";
import { db } from "@/db/schema";
import { formatThaiArea } from "@/domain/area";
import {
  calculateCycleMetrics,
  calculateFarmSummary,
  calculateOverheadAllocation,
  COST_CATEGORY_LABELS,
} from "@/domain/costing";
import { formatBaht } from "@/domain/money";
import { formatThaiDate, getTodayIso } from "@/domain/thaiDate";

export function BaacPrintReport() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const debts = useSafeLiveQuery(async () => (await db.debts.toArray()).filter(isNotDeleted), [], []);

  const calMode = profile?.calendarMode ?? "BE";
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
  const totalSqWah = (plots ?? []).reduce((s, p) => s + p.areaSqWah, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-5 rounded-[16px] border border-stone-300 bg-white p-4 text-black sm:space-y-6 sm:p-8">
      <div className="border-b-2 border-stone-800 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CalsFarmWordmark size="sm" variant="print" className="mb-1.5" />
            <h1 className="text-xl font-extrabold">
              รายงานสรุปต้นทุน-รายได้ และสถานะฟาร์ม ({profile?.farmName ?? "Cals Farm"})
            </h1>
            <p className="mt-1 text-sm">
              เจ้าของฟาร์ม: {profile?.ownerName ?? "-"} • จังหวัด: {profile?.province ?? "-"} • พื้นที่รวม{" "}
              {formatThaiArea(totalSqWah)}
            </p>
          </div>
          <div className="text-right text-xs">
            <div>จัดทำเมื่อ: {formatThaiDate(getTodayIso(), calMode, "long")}</div>
            <div>เอกสารสรุปประกอบการบริหารฟาร์ม / ยื่น ธ.ก.ส.</div>
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-base font-bold">1. สรุปภาพรวมทางการเงินของฟาร์ม</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-lg border border-stone-300 p-3 sm:p-4">
            <div className="text-xs text-stone-600">ต้นทุนรวมทั้งหมด</div>
            <div className="font-mono-num mt-1 text-lg font-extrabold">{formatBaht(summary.totalPlotCost)} บ.</div>
          </div>
          <div className="rounded-lg border border-stone-300 p-3 sm:p-4">
            <div className="text-xs text-stone-600">รายรับผลผลิตสะสม</div>
            <div className="font-mono-num mt-1 text-lg font-extrabold">{formatBaht(summary.totalFarmRevenue)} บ.</div>
          </div>
          <div className="rounded-lg border border-stone-300 p-3 sm:p-4">
            <div className="text-xs text-stone-600">กำไรสุทธิทางบัญชี</div>
            <div className="font-mono-num mt-1 text-lg font-extrabold">{formatBaht(summary.totalNetProfit)} บ.</div>
          </div>
          <div className="rounded-lg border border-stone-300 p-3 sm:p-4">
            <div className="text-xs text-stone-600">หนี้เงินเชื่อ / ธ.ก.ส. คงค้าง</div>
            <div className="font-mono-num mt-1 text-lg font-extrabold">{formatBaht(summary.totalOpenDebt)} บ.</div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-base font-bold">2. ต้นทุนและจุดคุ้มทุนแยกรายแปลง / รอบผลิต</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse border border-stone-400 text-xs sm:text-sm">
          <thead>
            <tr className="bg-stone-100">
              <th className="border border-stone-400 px-2.5 py-2 text-left">รอบปลูก / แปลง</th>
              <th className="border border-stone-400 px-2 py-2 text-right">พื้นที่</th>
              <th className="border border-stone-400 px-2 py-2 text-right">ต้นทุนรวม (บ.)</th>
              <th className="border border-stone-400 px-2 py-2 text-right">ราคาคุ้มทุน</th>
              <th className="border border-stone-400 px-2 py-2 text-right">รายรับ (บ.)</th>
              <th className="border border-stone-400 px-2 py-2 text-right">กำไรสุทธิ (บ.)</th>
            </tr>
          </thead>
          <tbody>
            {(cycles ?? []).map((cycle) => {
              const plot = plotMap.get(cycle.plotId);
              const m = calculateCycleMetrics(
                cycle,
                plot,
                transactions ?? [],
                cycle.status === "closed" ? 0 : overheadByPlot[cycle.plotId] ?? 0
              );
              return (
                <tr key={cycle.id}>
                  <td className="border border-stone-400 px-2.5 py-1.5">
                    <div className="font-bold">{cycle.name}</div>
                    <div className="text-[11px] text-stone-600">{plot?.name ?? "-"}</div>
                  </td>
                  <td className="border border-stone-400 px-2 py-1.5 text-right">
                    {plot ? formatThaiArea(plot.areaSqWah) : "-"}
                  </td>
                  <td className="border border-stone-400 px-2 py-1.5 text-right">
                    {formatBaht(m.totalCost)}
                  </td>
                  <td className="border border-stone-400 px-2 py-1.5 text-right">
                    {m.breakevenPricePerKg !== null ? `${formatBaht(m.breakevenPricePerKg, true)} บ./กก.` : "-"}
                  </td>
                  <td className="border border-stone-400 px-2 py-1.5 text-right">
                    {formatBaht(m.actualRevenue)}
                  </td>
                  <td className="border border-stone-400 px-2 py-1.5 text-right font-bold">
                    {formatBaht(m.netProfit)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-base font-bold">3. สรุปต้นทุนแยกตามหมวดค่าใช้จ่าย</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse border border-stone-400 text-xs sm:text-sm">
          <thead>
            <tr className="bg-stone-100">
              <th className="border border-stone-400 px-2.5 py-1.5 text-left">หมวดหมู่</th>
              <th className="border border-stone-400 px-2.5 py-1.5 text-right">จำนวนเงิน (บาท)</th>
              <th className="border border-stone-400 px-2.5 py-1.5 text-right">สัดส่วน (%)</th>
            </tr>
          </thead>
          <tbody>
            {summary.categoryBreakdown.map((c) => (
              <tr key={c.category}>
                <td className="border border-stone-400 px-2.5 py-1.5">{COST_CATEGORY_LABELS[c.category]}</td>
                <td className="border border-stone-400 px-2.5 py-1.5 text-right">{formatBaht(c.amount)}</td>
                <td className="border border-stone-400 px-2.5 py-1.5 text-right">{c.percent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <div className="pt-8 text-right text-xs text-stone-700">
        <div>ลงชื่อ...................................................... เจ้าของฟาร์ม / ผู้ขอรับรอง</div>
        <div className="mt-1">( {profile?.ownerName ?? "........................................"} )</div>
      </div>
    </div>
  );
}
