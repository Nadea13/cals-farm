"use client";

import { Check, Copy, PlusCircle, Tractor } from "lucide-react";
import { useState } from "react";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { ThaiAreaInput } from "@/components/ui/ThaiAreaInput";
import { formatThaiArea } from "@/domain/area";
import { calculateContractorFee } from "@/domain/calculators";
import { formatBaht } from "@/domain/money";
import type { TransactionPrefill } from "@/features/ledger/TransactionFormModal";
import { copyThaiSummaryText } from "@/lib/lineShare";

const CONTRACTOR_PRESETS = [
  { label: "ไถดะ/ไถแปร", rate: 450 },
  { label: "ทำเทือก/ตีดิน", rate: 750 },
  { label: "โดรนพ่นยา/ปุ๋ย", rate: 120 },
  { label: "รถเกี่ยวข้าว", rate: 600 },
  { label: "ขุดมันสำปะหลัง", rate: 800 },
] as const;

export function ContractorFeeTool({
  onQuickExpense,
}: {
  onQuickExpense: (prefill: TransactionPrefill) => void;
}) {
  const [serviceName, setServiceName] = useState("ค่าจ้างรถเกี่ยวข้าว");
  const [areaSqWah, setAreaSqWah] = useState(4000); // 10 ไร่
  const [ratePerRai, setRatePerRai] = useState(600);
  const [extraFee, setExtraFee] = useState(0);
  const [copied, setCopied] = useState(false);

  const res = calculateContractorFee({ areaSqWah, ratePerRai, extraFee });
  const summaryText = `${serviceName}: พื้นที่ ${formatThaiArea(areaSqWah)} (${res.areaRai} ไร่) x ${formatBaht(ratePerRai)} บ./ไร่${extraFee > 0 ? ` + เพิ่ม ${formatBaht(extraFee)} บ.` : ""} = รวม ${formatBaht(res.totalFee)} บาท`;

  return (
    <section className="surface-card p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Left Workbench Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Tractor aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                คำนวณค่าเหมาไถ-หว่าน-พ่น-เกี่ยว
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                คิดตามพื้นที่จริง (รวมเศษงาน-ตร.ว.) และบันทึกลงรายจ่ายแปลงได้ทันที
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CONTRACTOR_PRESETS.map((p) => {
              const active = serviceName === `ค่าจ้าง${p.label}` && ratePerRai === p.rate;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setServiceName(`ค่าจ้าง${p.label}`);
                    setRatePerRai(p.rate);
                  }}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[border-color] ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {p.label} ({p.rate} บ./ไร่)
                </button>
              );
            })}
          </div>

          <ThaiAreaInput valueSqWah={areaSqWah} onChangeSqWah={setAreaSqWah} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <PrecisionField
              label="ชื่องานจ้างเหมา"
              type="text"
              clearable
              value={serviceName}
              onChange={setServiceName}
            />
            <PrecisionField
              label="ค่าเหมาต่อไร่"
              unit="บ./ไร่"
              min={0}
              stepAmount={50}
              stepper
              value={ratePerRai}
              onChange={(val) => setRatePerRai(Number(val) || 0)}
            />
            <PrecisionField
              label="ค่าน้ำมัน/ขนย้ายเพิ่ม"
              unit="บาท"
              min={0}
              stepAmount={50}
              stepper
              value={extraFee}
              onChange={(val) => setExtraFee(Number(val) || 0)}
            />
          </div>
        </div>

        {/* Right Telemetry Result Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">ยอดสุทธิที่ต้องชำระ</div>
              <div className="font-display-num mt-1 text-3xl font-bold tracking-tight text-[var(--accent)]">
                {formatBaht(res.totalFee)} บาท
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">พื้นที่คำนวณ</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {res.areaRai} ไร่
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ค่าจ้างฐาน</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {formatBaht(res.baseFee)} บ.
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">ค่าน้ำมัน/ขนย้ายเพิ่ม</span>
                <span className="font-mono-num font-medium text-[var(--text-primary)]">
                  {formatBaht(extraFee)} บ.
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
                  category: "contractor_service",
                  title: `${serviceName} (${formatThaiArea(areaSqWah)})`,
                  amount: res.totalFee,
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
              <span>{copied ? "คัดลอกแล้ว" : "คัดลอกยอด"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
