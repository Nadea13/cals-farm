"use client";

import { Check, Copy, PlusCircle, Sprout } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { ThaiAreaInput } from "@/components/ui/ThaiAreaInput";
import { formatThaiArea } from "@/domain/area";
import { calculateSeedOrSeedling } from "@/domain/calculators";
import { formatBaht } from "@/domain/money";
import type { TransactionPrefill } from "@/features/ledger/TransactionFormModal";
import { copyThaiSummaryText } from "@/lib/lineShare";

export function SeedSpacingTool({
  onQuickExpense,
}: {
  onQuickExpense: (prefill: TransactionPrefill) => void;
}) {
  const [areaSqWah, setAreaSqWah] = useState(2000); // 5 ไร่
  const [mode, setMode] = useState<"spacing" | "broadcast">("spacing");
  const [rowSpacingM, setRowSpacingM] = useState(8);
  const [plantSpacingM, setPlantSpacingM] = useState(8);
  const [seedRateKgPerRai, setSeedRateKgPerRai] = useState(25);
  const [replantBufferPercent, setReplantBufferPercent] = useState(10);
  const [seedPricePerKg, setSeedPricePerKg] = useState(150);
  const [copied, setCopied] = useState(false);

  const res = calculateSeedOrSeedling({
    areaSqWah,
    mode,
    rowSpacingM,
    plantSpacingM,
    seedRateKgPerRai,
    replantBufferPercent,
    seedPricePerKg,
  });

  const summaryText =
    mode === "spacing"
      ? `คำนวณต้นกล้า/หลุม (${formatThaiArea(areaSqWah)}): ระยะ ${rowSpacingM}x${plantSpacingM} ม. = ${res.basePlantsOrHills.toLocaleString("th-TH")} ต้น (+เผื่อซ่อม ${replantBufferPercent}% = ${res.totalWithBuffer.toLocaleString("th-TH")} ต้น)`
      : `คำนวณเมล็ดหว่าน (${formatThaiArea(areaSqWah)}): อัตรา ${seedRateKgPerRai} กก./ไร่ (+เผื่อ ${replantBufferPercent}%) = ${res.totalSeedKg.toLocaleString("th-TH")} กก.`;

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Sprout aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                คำนวณปริมาณเมล็ดพันธุ์ / ต้นกล้า / ท่อนพันธุ์
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                เลือกได้ทั้งแบบกำหนดระยะปลูก (ทุเรียน/มันสำปะหลัง/ข้าวโพด) และแบบหว่าน (ข้าว/ปอเทือง)
              </p>
            </div>
          </div>

          {/* Segmented Mode Control */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("spacing")}
              className={`min-h-10 cursor-pointer rounded-full border px-3 py-2 text-xs transition-colors ${
                mode === "spacing"
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              ปลูกเป็นหลุม / ต้น (ระยะ x ระยะ)
            </button>
            <button
              type="button"
              onClick={() => setMode("broadcast")}
              className={`min-h-10 cursor-pointer rounded-full border px-3 py-2 text-xs transition-colors ${
                mode === "broadcast"
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              หว่าน / อัตรา กก. ต่อไร่
            </button>
          </div>

          <ThaiAreaInput valueSqWah={areaSqWah} onChangeSqWah={setAreaSqWah} />

          {mode === "spacing" ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <PrecisionField
                label="ระหว่างแถว"
                unit="ม."
                min={0.1}
                stepAmount={0.5}
                stepper
                value={rowSpacingM}
                onChange={(val) => setRowSpacingM(Number(val) || 0.1)}
              />
              <PrecisionField
                label="ระหว่างต้น"
                unit="ม."
                min={0.1}
                stepAmount={0.5}
                stepper
                value={plantSpacingM}
                onChange={(val) => setPlantSpacingM(Number(val) || 0.1)}
              />
              <PrecisionField
                label="เผื่อซ่อมตาย"
                unit="%"
                min={0}
                max={50}
                integer
                stepAmount={5}
                stepper
                value={replantBufferPercent}
                onChange={(val) => setReplantBufferPercent(Number(val) || 0)}
              />
              <PrecisionField
                label="ราคาต่อต้น/ท่อน"
                unit="บาท"
                min={0}
                stepAmount={10}
                stepper
                value={seedPricePerKg}
                onChange={(val) => setSeedPricePerKg(Number(val) || 0)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <PrecisionField
                label="อัตราหว่าน"
                unit="กก./ไร่"
                min={0}
                stepAmount={5}
                stepper
                value={seedRateKgPerRai}
                onChange={(val) => setSeedRateKgPerRai(Number(val) || 0)}
              />
              <PrecisionField
                label="เผื่อเพิ่ม"
                unit="%"
                min={0}
                max={50}
                integer
                stepAmount={5}
                stepper
                value={replantBufferPercent}
                onChange={(val) => setReplantBufferPercent(Number(val) || 0)}
              />
              <PrecisionField
                label="ราคาเมล็ดพันธุ์"
                unit="บ./กก."
                min={0}
                value={seedPricePerKg}
                onChange={(val) => setSeedPricePerKg(Number(val) || 0)}
              />
            </div>
          )}
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {mode === "spacing"
                  ? `ปริมาณต้นกล้าทั้งหมด (+เผื่อ ${replantBufferPercent}%)`
                  : `ปริมาณเมล็ดพันธุ์รวม (+เผื่อ ${replantBufferPercent}%)`}
              </div>
              <div className="font-display-num mt-1 text-3xl font-bold tracking-tight text-[var(--accent)]">
                {mode === "spacing"
                  ? `${res.totalWithBuffer.toLocaleString("th-TH")} ต้น`
                  : `${res.totalSeedKg.toLocaleString("th-TH")} กก.`}
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              {mode === "spacing" ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">จำนวนพอดีพื้นที่</span>
                  <span className="font-mono-num font-medium text-[var(--text-primary)]">
                    {res.basePlantsOrHills.toLocaleString("th-TH")} ต้น/หลุม
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">พื้นที่ทั้งหมด</span>
                  <span className="font-mono-num font-medium text-[var(--text-primary)]">
                    {res.areaRai} ไร่
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">งบค่าพันธุ์โดยประมาณ</span>
                <span className="font-mono-num font-semibold text-[var(--semantic-warning)]">
                  {res.estimatedCost !== null ? `${formatBaht(res.estimatedCost)} บ.` : "-"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {res.estimatedCost !== null && res.estimatedCost > 0 && (
              <button
                type="button"
                onClick={() =>
                  onQuickExpense({
                    type: "expense",
                    category: "seed_seedling",
                    title:
                      mode === "spacing"
                        ? `ซื้อต้นกล้า/ท่อนพันธุ์ ${res.totalWithBuffer.toLocaleString("th-TH")} ต้น`
                        : `ซื้อเมล็ดพันธุ์ ${res.totalSeedKg} กก.`,
                    amount: res.estimatedCost ?? 0,
                  })
                }
                className="btn-field btn-primary w-full"
              >
                <PlusCircle aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                <span>บันทึกลงรายจ่ายแปลง</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                if (await copyThaiSummaryText(summaryText)) {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }
              }}
              className="btn-field btn-secondary w-full"
            >
              {copied ? (
                <Check aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--semantic-positive)]" />
              ) : (
                <Copy aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              )}
              <span>{copied ? "คัดลอกแล้ว" : "คัดลอกผลคำนวณ"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
