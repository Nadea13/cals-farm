"use client";

import { Scale } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { raiDecimalToSqWah } from "@/domain/area";
import { calculateQuickBreakeven } from "@/domain/calculators";
import { formatBaht } from "@/domain/money";

export function QuickBreakevenTool() {
  const [totalCost, setTotalCost] = useState(35000);
  const [expectedYieldKg, setExpectedYieldKg] = useState(5500);
  const [expectedPricePerKg, setExpectedPricePerKg] = useState(13.5);
  const [areaRai, setAreaRai] = useState(10);

  const res = calculateQuickBreakeven({
    totalCost,
    expectedYieldKg,
    expectedPricePerKg,
    areaSqWah: raiDecimalToSqWah(areaRai),
  });

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Scale aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                คำนวณจุดคุ้มทุนด่วน (Quick Breakeven)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                ใส่ต้นทุน ผลผลิต และราคาขายที่คาดว่าจะได้ เพื่อเช็กราคาขายต่ำสุดที่ไม่ขาดทุน
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <PrecisionField
              label="ต้นทุนรวม"
              unit="บาท"
              min={0}
              large
              value={totalCost}
              onChange={(val) => setTotalCost(Number(val) || 0)}
            />
            <PrecisionField
              label="คาดว่าได้ผลผลิต"
              unit="กก."
              min={0}
              large
              value={expectedYieldKg}
              onChange={(val) => setExpectedYieldKg(Number(val) || 0)}
            />
            <PrecisionField
              label="ราคาขายที่คาด"
              unit="บ./กก."
              min={0}
              stepAmount={0.5}
              stepper
              value={expectedPricePerKg}
              onChange={(val) => setExpectedPricePerKg(Number(val) || 0)}
            />
            <PrecisionField
              label="พื้นที่ปลูก"
              unit="ไร่"
              min={0}
              stepAmount={1}
              stepper
              value={areaRai}
              onChange={(val) => setAreaRai(Number(val) || 0)}
            />
          </div>
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                ราคาขายคุ้มทุนต่ำสุด
              </div>
              <div className="font-display-num mt-1 text-3xl font-bold tracking-tight text-[var(--accent)]">
                {res.breakevenPricePerKg !== null
                  ? `${formatBaht(res.breakevenPricePerKg, true)} บ./กก.`
                  : "-"}
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ผลผลิตขั้นต่ำคุ้มทุน</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {res.breakevenYieldKg !== null ? `${formatBaht(res.breakevenYieldKg)} กก.` : "-"}
                  {res.breakevenYieldPerRai !== null && (
                    <span className="ml-1 text-[var(--text-muted)]">
                      ({formatBaht(res.breakevenYieldPerRai)}/ไร่)
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">รายรับคาดการณ์</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {formatBaht(res.expectedRevenue)} บ.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">กำไรคาดการณ์</span>
                <span
                  className={`font-mono-num font-semibold ${
                    res.projectedProfit >= 0
                      ? "text-[var(--semantic-positive)]"
                      : "text-[var(--semantic-negative)]"
                  }`}
                >
                  {res.projectedProfit >= 0 ? "+" : ""}
                  {formatBaht(res.projectedProfit)} บ.
                  {res.roiPercent !== null && (
                    <span className="ml-1 font-normal text-[var(--text-secondary)]">
                      ({res.roiPercent}%)
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
