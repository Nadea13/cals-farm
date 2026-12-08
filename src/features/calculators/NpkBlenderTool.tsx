"use client";

import { AlertTriangle, Check, Copy, FlaskConical, PlusCircle } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { calculateNpkBlend } from "@/domain/calculators";
import { formatBaht } from "@/domain/money";
import type { TransactionPrefill } from "@/features/ledger/TransactionFormModal";
import { copyThaiSummaryText } from "@/lib/lineShare";

const NPK_PRESETS = [
  { n: 15, p: 15, k: 15 },
  { n: 16, p: 8, k: 8 },
  { n: 16, p: 20, k: 0 },
  { n: 13, p: 13, k: 21 },
] as const;

const WEIGHT_CHIPS = [50, 100, 250, 500] as const;

export function NpkBlenderTool({
  onQuickExpense,
}: {
  onQuickExpense: (prefill: TransactionPrefill) => void;
}) {
  const [targetN, setTargetN] = useState(15);
  const [targetP, setTargetP] = useState(15);
  const [targetK, setTargetK] = useState(15);
  const [totalWeightKg, setTotalWeightKg] = useState(100);
  const [priceUrea, setPriceUrea] = useState(880);
  const [priceDap, setPriceDap] = useState(1250);
  const [priceMop, setPriceMop] = useState(950);
  const [commercialPrice, setCommercialPrice] = useState(1100);
  const [copied, setCopied] = useState(false);

  const res = calculateNpkBlend({
    targetN,
    targetP,
    targetK,
    totalWeightKg,
    priceUreaPer50Kg: priceUrea,
    priceDapPer50Kg: priceDap,
    priceMopPer50Kg: priceMop,
    commercialBagPricePer50Kg: commercialPrice,
  });

  const formulaLabel = `${targetN}-${targetP}-${targetK}`;
  const summaryText = `สูตรผสมปุ๋ย ${formulaLabel} (${totalWeightKg} กก.):\n- ยูเรีย 46-0-0: ${res.urea46_0_0_Kg} กก.\n- ไดแอมโมเนียม 18-46-0: ${res.dap18_46_0_Kg} กก.\n- โพแทสเซียม 0-0-60: ${res.mop0_0_60_Kg} กก.\n- สารตัวเติม: ${res.fillerKg} กก.\nต้นทุนรวมประมาณ ${formatBaht(res.totalEstimatedCost)} บาท (เฉลี่ย ${formatBaht(res.costPer50KgBag)} บ./กระสอบ 50 กก.)`;

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <FlaskConical aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                คำนวณสูตรผสมแม่ปุ๋ย NPK ใช้เอง
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                ใช้แม่ปุ๋ย 46-0-0 (ยูเรีย), 18-46-0 (DAP), และ 0-0-60 (MOP) เทียบความคุ้มค่ากับปุ๋ยสำเร็จ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {NPK_PRESETS.map((preset) => {
              const active = targetN === preset.n && targetP === preset.p && targetK === preset.k;
              return (
                <button
                  key={`${preset.n}-${preset.p}-${preset.k}`}
                  type="button"
                  onClick={() => {
                    setTargetN(preset.n);
                    setTargetP(preset.p);
                    setTargetK(preset.k);
                  }}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[border-color] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  สูตร {preset.n}-{preset.p}-{preset.k}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <PrecisionField
              label="N (หน้า)"
              unit="%"
              min={0}
              max={46}
              integer
              value={targetN}
              onChange={(val) => setTargetN(Number(val) || 0)}
            />
            <PrecisionField
              label="P (กลาง)"
              unit="%"
              min={0}
              max={46}
              integer
              value={targetP}
              onChange={(val) => setTargetP(Number(val) || 0)}
            />
            <PrecisionField
              label="K (ท้าย)"
              unit="%"
              min={0}
              max={60}
              integer
              value={targetK}
              onChange={(val) => setTargetK(Number(val) || 0)}
            />
            <PrecisionField
              label="น้ำหนักรวม"
              unit="กก."
              min={1}
              integer
              stepAmount={50}
              stepper
              value={totalWeightKg}
              onChange={(val) => setTotalWeightKg(Number(val) || 0)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-[var(--text-muted)]">น้ำหนักด่วน:</span>
            {WEIGHT_CHIPS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setTotalWeightKg(w)}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono-num text-xs font-medium transition-[border-color] ${
                  totalWeightKg === w
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {w} กก.
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <PrecisionField
              label="ราคา 46-0-0"
              unit="บ./50กก."
              min={0}
              value={priceUrea}
              onChange={(val) => setPriceUrea(Number(val) || 0)}
            />
            <PrecisionField
              label="ราคา 18-46-0"
              unit="บ./50กก."
              min={0}
              value={priceDap}
              onChange={(val) => setPriceDap(Number(val) || 0)}
            />
            <PrecisionField
              label="ราคา 0-0-60"
              unit="บ./50กก."
              min={0}
              value={priceMop}
              onChange={(val) => setPriceMop(Number(val) || 0)}
            />
            <PrecisionField
              label="ปุ๋ยสำเร็จเทียบ"
              unit="บ./50กก."
              min={0}
              value={commercialPrice}
              onChange={(val) => setCommercialPrice(Number(val) || 0)}
            />
          </div>

          {(res.warningExcessN || res.warningOverWeight) && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] p-3 text-xs font-medium text-[var(--semantic-warning)]">
              <AlertTriangle aria-hidden="true" strokeWidth={1.5} className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                {res.warningExcessN && (
                  <p>สูตรนี้มี P สูงเมื่อเทียบกับ N ทำให้ไนโตรเจนจาก 18-46-0 เกินเป้าเล็กน้อย</p>
                )}
                {res.warningOverWeight && (
                  <p>น้ำหนักแม่ปุ๋ยรวมเกินเป้าหมายที่ตั้งไว้ (ความเข้มข้นสูตรสูง)</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                ต้นทุนผสมรวม ({totalWeightKg} กก.)
              </div>
              <div className="font-display-num mt-1 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                {formatBaht(res.totalEstimatedCost)} บ.
              </div>
              <div className="font-mono-num mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)]">
                <span>เฉลี่ย {formatBaht(res.costPer50KgBag)} บ./กระสอบ</span>
                {res.savingsVsCommercialPer50Kg !== null && (
                  <span
                    className={
                      res.savingsVsCommercialPer50Kg >= 0
                        ? "font-medium text-[var(--semantic-positive)]"
                        : "font-medium text-[var(--semantic-negative)]"
                    }
                  >
                    {res.savingsVsCommercialPer50Kg >= 0
                      ? `ประหยัด ${formatBaht(res.savingsVsCommercialPer50Kg)} บ./กระสอบ`
                      : `แพงกว่า ${formatBaht(Math.abs(res.savingsVsCommercialPer50Kg))} บ./กระสอบ`}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ยูเรีย 46-0-0</span>
                <span className="font-mono-num font-semibold text-[var(--accent)]">
                  {res.urea46_0_0_Kg} กก.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">DAP 18-46-0</span>
                <span className="font-mono-num font-semibold text-[var(--accent)]">
                  {res.dap18_46_0_Kg} กก.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">MOP 0-0-60</span>
                <span className="font-mono-num font-semibold text-[var(--accent)]">
                  {res.mop0_0_60_Kg} กก.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">สารตัวเติม (ดิน/หินปูน)</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {res.fillerKg} กก.
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                onQuickExpense({
                  type: "expense",
                  category: "fertilizer",
                  title: `ผสมปุ๋ยสูตร ${formulaLabel} (${totalWeightKg} กก.)`,
                  amount: res.totalEstimatedCost,
                })
              }
              className="btn-field btn-primary w-full"
            >
              <PlusCircle aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>บันทึกลงรายจ่ายแปลง</span>
            </button>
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
              <span>{copied ? "คัดลอกแล้ว" : "คัดลอกสูตรผสม"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
