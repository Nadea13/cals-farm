"use client";

import { Info, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { calculateCycleMetrics, calculateOverheadAllocation } from "@/domain/costing";
import { formatBaht } from "@/domain/money";
import { generatePriceSensitivitySeries, simulateWhatIf } from "@/domain/whatIf";
import { SensitivityChart } from "./SensitivityChart";

export function WhatIfSimulatorPanel() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [selectedCycleId, setSelectedCycleId] = useState("custom");
  const [baseCost, setBaseCost] = useState(35000);
  const [baseYieldKg, setBaseYieldKg] = useState(6500);
  const [basePricePerKg, setBasePricePerKg] = useState(14);

  const [priceDelta, setPriceDelta] = useState(0);
  const [yieldDelta, setYieldDelta] = useState(0);
  const [extraCost, setExtraCost] = useState(0);

  useEffect(() => {
    if ((cycles ?? []).length > 0 && selectedCycleId === "custom") {
      const activeFirst = (cycles ?? []).find((c) => c.status !== "closed") ?? (cycles ?? [])[0];
      if (activeFirst) setSelectedCycleId(activeFirst.id);
    }
  }, [cycles, selectedCycleId]);

  useEffect(() => {
    if (selectedCycleId === "custom") return;
    const cyc = (cycles ?? []).find((c) => c.id === selectedCycleId);
    if (!cyc) return;
    const plot = (plots ?? []).find((p) => p.id === cyc.plotId);
    const overheadTotal = (transactions ?? [])
      .filter((t) => t.affectsPlotCost && t.type === "expense" && t.ledgerScope === "farm_overhead")
      .reduce((s, t) => s + t.amount, 0);
    const allocMap = calculateOverheadAllocation(
      overheadTotal,
      plots ?? [],
      profile?.overheadAllocationMethod ?? "area"
    );
    const m = calculateCycleMetrics(cyc, plot, transactions ?? [], allocMap[cyc.plotId] ?? 0);
    setBaseCost(Math.round(m.totalCost));
    setBaseYieldKg(cyc.targetYieldKg || 5000);
    setBasePricePerKg(cyc.targetPricePerKg || 12);
  }, [selectedCycleId, cycles, plots, transactions, profile?.overheadAllocationMethod]);

  const input = {
    baseCost,
    baseYieldKg,
    basePricePerKg,
    priceDeltaPercent: priceDelta,
    yieldDeltaPercent: yieldDelta,
    extraCost,
  };
  const sim = simulateWhatIf(input);
  const series = generatePriceSensitivitySeries(input);

  const isAdjusted = priceDelta !== 0 || yieldDelta !== 0 || extraCost !== 0;
  const hasNoCycles = (cycles ?? []).length === 0;
  const selectedCycleHasZeroCost = selectedCycleId !== "custom" && baseCost === 0;
  const extraCostMax = Math.max(50000, Math.ceil((baseCost || 50000) / 10000) * 10000);
  const extraCostStep = extraCostMax > 200000 ? 5000 : 1000;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="surface-card space-y-4 p-4 sm:space-y-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              จำลองสถานการณ์กำไร-ขาดทุน
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              ดึงต้นทุนจริงของรอบปลูกมาลองเลื่อนปรับราคาขาย ผลผลิต และค่าใช้จ่ายที่อาจเพิ่ม
            </p>
          </div>
          {isAdjusted && (
            <button
              type="button"
              onClick={() => {
                setPriceDelta(0);
                setYieldDelta(0);
                setExtraCost(0);
              }}
              className="btn-field btn-secondary h-9 min-h-0 px-3 text-xs"
            >
              <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
              <span>รีเซ็ตค่าจำลอง</span>
            </button>
          )}
        </div>

        {(hasNoCycles || selectedCycleHasZeroCost) && (
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <Info aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            {hasNoCycles ? (
              <span>
                ยังไม่มีรอบปลูกในฟาร์ม ระบบแสดงตัวเลขจำลองเริ่มต้นให้ทดลองปรับก่อน หรือ{" "}
                <Link
                  href="/plots"
                  className="font-medium text-[var(--accent)] underline underline-offset-2"
                >
                  เพิ่มแปลงและรอบปลูก
                </Link>{" "}
                เพื่อดึงต้นทุนจริง
              </span>
            ) : (
              <span>
                รอบปลูกนี้ยังไม่มียอดต้นทุนบันทึกไว้ สามารถกรอกต้นทุนฐานเองหรือเลื่อนแถบต้นทุนเพิ่มด้านล่างได้ทันที
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:gap-4">
          <div>
            <label className="field-label">ดึงข้อมูลจากรอบปลูก</label>
            <select
              value={selectedCycleId}
              onChange={(e) => setSelectedCycleId(e.target.value)}
              className="input-sunlit"
            >
              <option value="custom">กรอกตัวเลขจำลองเอง</option>
              {(cycles ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">ต้นทุนฐาน (บาท)</label>
            <input
              type="number"
              min={0}
              value={baseCost}
              onChange={(e) => {
                setSelectedCycleId("custom");
                setBaseCost(Number(e.target.value) || 0);
              }}
              className="input-sunlit font-mono-num font-semibold"
            />
          </div>
          <div>
            <label className="field-label">ผลผลิตฐาน (กก.)</label>
            <input
              type="number"
              min={0}
              value={baseYieldKg}
              onChange={(e) => {
                setSelectedCycleId("custom");
                setBaseYieldKg(Number(e.target.value) || 0);
              }}
              className="input-sunlit font-mono-num font-semibold"
            />
          </div>
          <div>
            <label className="field-label">ราคาขายฐาน (บ./กก.)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={basePricePerKg}
              onChange={(e) => {
                setSelectedCycleId("custom");
                setBasePricePerKg(Number(e.target.value) || 0);
              }}
              className="input-sunlit font-mono-num font-semibold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 md:grid-cols-3">
          <div>
            <div className="flex justify-between gap-2 text-sm font-semibold">
              <span className="text-[var(--text-primary)]">ปรับราคาขาย:</span>
              <span
                className={`font-mono-num ${
                  priceDelta >= 0 ? "text-[var(--accent)]" : "text-[var(--semantic-negative)]"
                }`}
              >
                {priceDelta > 0 ? "+" : ""}
                {priceDelta}% ({formatBaht(sim.simulatedPricePerKg, true)} บ./กก.)
              </span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              step={5}
              value={priceDelta}
              onChange={(e) => setPriceDelta(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <div className="flex justify-between gap-2 text-sm font-semibold">
              <span className="text-[var(--text-primary)]">ปรับปริมาณผลผลิต:</span>
              <span
                className={`font-mono-num ${
                  yieldDelta >= 0 ? "text-[var(--accent)]" : "text-[var(--semantic-negative)]"
                }`}
              >
                {yieldDelta > 0 ? "+" : ""}
                {yieldDelta}% ({formatBaht(sim.simulatedYieldKg)} กก.)
              </span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              step={5}
              value={yieldDelta}
              onChange={(e) => setYieldDelta(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <div className="flex justify-between gap-2 text-sm font-semibold">
              <span className="text-[var(--text-primary)]">ต้นทุนที่จะเพิ่มจนจบ:</span>
              <span className="font-mono-num text-[var(--semantic-warning)]">
                +{formatBaht(extraCost)} บ.
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={extraCostMax}
              step={extraCostStep}
              value={Math.min(extraCost, extraCostMax)}
              onChange={(e) => setExtraCost(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--accent)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4">
            <div className="text-xs text-[var(--text-secondary)]">รายรับคาดการณ์</div>
            <div className="font-mono-num mt-1 text-lg font-semibold text-[var(--accent)]">
              {formatBaht(sim.simulatedRevenue)} บ.
            </div>
          </div>
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4">
            <div className="text-xs text-[var(--text-secondary)]">กำไรสุทธิคาดการณ์</div>
            <div
              className={`font-mono-num mt-1 text-lg font-semibold ${
                sim.simulatedProfit >= 0 ? "text-[var(--accent)]" : "text-[var(--semantic-negative)]"
              }`}
            >
              {sim.simulatedProfit >= 0 ? "+" : ""}
              {formatBaht(sim.simulatedProfit)} บ.
            </div>
          </div>
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4">
            <div className="text-xs text-[var(--text-secondary)]">ราคาขายคุ้มทุนใหม่</div>
            <div className="font-mono-num mt-1 text-lg font-semibold text-[var(--semantic-warning)]">
              {sim.breakevenPricePerKg !== null ? `${formatBaht(sim.breakevenPricePerKg, true)} บ.` : "-"}
            </div>
          </div>
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4">
            <div className="text-xs text-[var(--text-secondary)]">เผื่อปลอดภัย / ROI</div>
            <div className="font-mono-num mt-1 text-base font-semibold text-[var(--text-primary)]">
              {sim.safetyMarginPercent !== null ? `${sim.safetyMarginPercent}%` : "-"} /{" "}
              {sim.roiPercent !== null ? `${sim.roiPercent}%` : "-"}
            </div>
          </div>
        </div>
      </div>

      <SensitivityChart series={series} />
    </div>
  );
}
