"use client";

import { Check, Copy, Droplets, PlusCircle } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { calculateSprayMix } from "@/domain/calculators";
import { formatBaht } from "@/domain/money";
import type { TransactionPrefill } from "@/features/ledger/TransactionFormModal";
import { copyThaiSummaryText } from "@/lib/lineShare";

export function SprayMixTool({
  onQuickExpense,
}: {
  onQuickExpense: (prefill: TransactionPrefill) => void;
}) {
  const [tankSizeLiters, setTankSizeLiters] = useState(20);
  const [tankCount, setTankCount] = useState(5);
  const [ratePer20Liters, setRatePer20Liters] = useState(30);
  const [packSizeAmount, setPackSizeAmount] = useState(1000);
  const [chemicalPricePerPack, setChemicalPricePerPack] = useState(420);
  const [unitLabel, setUnitLabel] = useState<"ซีซี (มล.)" | "กรัม">("ซีซี (มล.)");
  const [copied, setCopied] = useState(false);

  const shortUnit = unitLabel === "ซีซี (มล.)" ? "ซีซี" : "กรัม";
  const res = calculateSprayMix({
    tankSizeLiters,
    tankCount,
    ratePer20Liters,
    packSizeAmount,
    chemicalPricePerPack,
  });

  const summaryText = `สูตรผสมยาพ่น/ฮอร์โมน:\n- ถัง ${tankSizeLiters} ลิตร จำนวน ${tankCount} ถัง (น้ำรวม ${res.totalWaterLiters} ลิตร)\n- ใส่ยาถังละ ${res.amountPerTank} ${unitLabel} (~${res.tablespoonsPerTank} ช้อนแกง)\n- ใช้สารทั้งหมด ${res.totalChemicalNeeded} ${unitLabel} (ประมาณ ${formatBaht(res.estimatedCost ?? 0)} บ.)`;

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Droplets aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                คำนวณอัตราผสมยา / ฮอร์โมนพ่นทางใบ
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                รองรับเป้ 16/20 ลิตร ถังใหญ่ 200 ลิตร และถังโดรน 30 ลิตร พร้อมแปลงเป็นช้อนแกง (15 มล.)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[16, 20, 30, 200].map((size) => {
              const active = tankSizeLiters === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setTankSizeLiters(size)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[border-color] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  ถัง {size} ลิตร{size === 30 ? " (โดรน)" : ""}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <PrecisionField
              label="ขนาดถัง"
              unit="ลิตร"
              min={1}
              stepAmount={5}
              stepper
              value={tankSizeLiters}
              onChange={(val) => setTankSizeLiters(Number(val) || 0)}
            />
            <PrecisionField
              label="จำนวนถังที่พ่น"
              unit="ถัง"
              min={1}
              integer
              stepAmount={1}
              stepper
              value={tankCount}
              onChange={(val) => setTankCount(Number(val) || 0)}
            />
            <PrecisionField
              label="อัตราต่อน้ำ 20 ลิตร"
              unit={shortUnit}
              min={0}
              stepAmount={5}
              stepper
              value={ratePer20Liters}
              onChange={(val) => setRatePer20Liters(Number(val) || 0)}
              rightLabel={
                <div className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-0.5 text-[10px]">
                  {(["ซีซี (มล.)", "กรัม"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnitLabel(u)}
                      className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
                        unitLabel === u
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                          : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {u === "ซีซี (มล.)" ? "ซีซี" : "กรัม"}
                    </button>
                  ))}
                </div>
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <PrecisionField
              label="ขนาดบรรจุต่อขวด / ซอง"
              unit={shortUnit}
              min={1}
              value={packSizeAmount}
              onChange={(val) => setPackSizeAmount(Number(val) || 0)}
            />
            <PrecisionField
              label="ราคาต่อขวด / ซอง"
              unit="บาท"
              min={0}
              value={chemicalPricePerPack}
              onChange={(val) => setChemicalPricePerPack(Number(val) || 0)}
            />
          </div>
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">ตวงใส่ต่อ 1 ถัง</div>
              <div className="font-display-num mt-1 text-3xl font-bold tracking-tight text-[var(--accent)]">
                {res.amountPerTank} {shortUnit}
              </div>
              <div className="font-mono-num mt-1 text-xs text-[var(--text-secondary)]">
                ประมาณ ~{res.tablespoonsPerTank} ช้อนแกง ต่อถัง {tankSizeLiters} ลิตร
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">น้ำรวมทั้งหมด</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {res.totalWaterLiters.toLocaleString("th-TH")} ลิตร
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ใช้สารรวมทั้งหมด</span>
                <span className="font-mono-num font-semibold text-[var(--semantic-warning)]">
                  {res.totalChemicalNeeded.toLocaleString("th-TH")} {unitLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ค่ายาโดยประมาณ</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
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
                    category: "pesticide_herbicide",
                    title: `ค่ายาพ่น/ฮอร์โมน (${tankCount} ถัง)`,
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
              <span>{copied ? "คัดลอกแล้ว" : "คัดลอกอัตราผสม"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
