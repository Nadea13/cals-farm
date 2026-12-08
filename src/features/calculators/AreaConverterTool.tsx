"use client";

import { Check, Copy, Ruler } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { ThaiAreaInput } from "@/components/ui/ThaiAreaInput";
import {
  formatThaiArea,
  raiDecimalToSqWah,
  sqMetersToSqWah,
  sqWahToAcres,
  sqWahToHectares,
  sqWahToRaiDecimal,
  sqWahToSqMeters,
} from "@/domain/area";
import { copyThaiSummaryText } from "@/lib/lineShare";

export function AreaConverterTool() {
  const [totalSqWah, setTotalSqWah] = useState(1150); // 2 ไร่ 3 งาน 50 ตร.ว.
  const [copied, setCopied] = useState(false);

  const raiDecimal = sqWahToRaiDecimal(totalSqWah);
  const sqMeters = sqWahToSqMeters(totalSqWah);
  const hectares = sqWahToHectares(totalSqWah);
  const acres = sqWahToAcres(totalSqWah);

  const summaryText = `แปลงขนาดพื้นที่: ${formatThaiArea(totalSqWah)} = ${raiDecimal} ไร่ = ${sqMeters.toLocaleString("th-TH")} ตร.ม. (${hectares} เฮกตาร์ / ${acres} เอเคอร์)`;

  const handleCopy = async () => {
    if (await copyThaiSummaryText(summaryText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Ruler aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                ตัวแปลงพื้นที่ไทย (ไร่ - งาน - ตร.ว.)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                1 ไร่ = 4 งาน = 400 ตร.ว. = 1,600 ตร.ม. ปรับค่าช่องไหนช่องอื่นคำนวณให้ทันที
              </p>
            </div>
          </div>

          <ThaiAreaInput valueSqWah={totalSqWah} onChangeSqWah={setTotalSqWah} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <PrecisionField
              label="หรือกรอกเป็นไร่ (ทศนิยม)"
              unit="ไร่"
              min={0}
              stepAmount={0.25}
              stepper
              value={raiDecimal}
              onChange={(val) => setTotalSqWah(raiDecimalToSqWah(Number(val) || 0))}
            />
            <PrecisionField
              label="หรือกรอกเป็นตารางเมตร"
              unit="ตร.ม."
              min={0}
              stepAmount={100}
              stepper
              value={sqMeters}
              onChange={(val) => setTotalSqWah(sqMetersToSqWah(Number(val) || 0))}
            />
          </div>
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">ขนาดพื้นที่สุทธิ</div>
              <div className="font-display-num mt-1 text-2xl font-bold tracking-tight text-[var(--accent)]">
                {formatThaiArea(totalSqWah)}
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ตารางวาทั้งหมด</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {totalSqWah.toLocaleString("th-TH")} ตร.ว.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ไร่ (ทศนิยม)</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {raiDecimal.toLocaleString("th-TH")} ไร่
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ตารางเมตร</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {sqMeters.toLocaleString("th-TH")} ตร.ม.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">เฮกตาร์ (ha)</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {hectares} ha
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">เอเคอร์ (acre)</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {acres} ac
                </span>
              </div>
            </div>
          </div>

          <button type="button" onClick={handleCopy} className="btn-field btn-secondary w-full">
            {copied ? (
              <Check aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--semantic-positive)]" />
            ) : (
              <Copy aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            )}
            <span>{copied ? "คัดลอกแล้ว" : "คัดลอกผลแปลงพื้นที่"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
