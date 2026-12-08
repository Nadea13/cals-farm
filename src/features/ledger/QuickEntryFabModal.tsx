"use client";

import { Plus, Zap } from "lucide-react";
import { useState } from "react";
import { createMeta, isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { CostCategory, LedgerScope, PaymentMethod, QuickPreset, Transaction } from "@/db/types";
import { COST_CATEGORY_LABELS, resolveLedgerFlags } from "@/domain/costing";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { PhotoAttachmentPicker } from "@/components/ui/PhotoAttachmentPicker";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { PrecisionSelect } from "@/components/ui/PrecisionSelect";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";
import { ThaiVoiceInputButton } from "@/components/ui/ThaiVoiceInputButton";

export function QuickEntryFabModal() {
  const [open, setOpen] = useState(false);
  const presets = useSafeLiveQuery(async () => (await db.quickPresets.toArray()).filter(isNotDeleted), [], []);
  const plots = useSafeLiveQuery(
    async () => (await db.plots.toArray()).filter((p) => isNotDeleted(p) && p.isActive),
    [],
    []
  );
  const cycles = useSafeLiveQuery(
    async () => (await db.cycles.toArray()).filter((c) => isNotDeleted(c) && c.status !== "closed"),
    [],
    []
  );
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [date, setDate] = useState(getTodayIso());
  const [category, setCategory] = useState<CostCategory>("fuel_energy");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [plotId, setPlotId] = useState<string>("");
  const [cycleId, setCycleId] = useState<string>("");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const applyPreset = (p: QuickPreset) => {
    setTitle(p.label);
    setAmount(String(p.defaultAmount));
    setCategory(p.category);
    setPaymentMethod(p.defaultPaymentMethod);
    if (p.defaultPlotId) {
      setPlotId(p.defaultPlotId);
      const firstCycle = (cycles ?? []).find((c) => c.plotId === p.defaultPlotId);
      setCycleId(firstCycle?.id ?? "");
    } else {
      setPlotId("");
      setCycleId("");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numAmount) || numAmount <= 0) return;

    setSaving(true);
    try {
      const ledgerScope: LedgerScope = plotId ? "plot_direct" : "farm_overhead";
      const flags = resolveLedgerFlags(ledgerScope, paymentMethod);
      const tx: Transaction = {
        ...createMeta(),
        date,
        type: "expense",
        ledgerScope,
        category,
        title: title.trim(),
        amount: Math.round(numAmount * 100) / 100,
        plotId: plotId || null,
        cycleId: plotId ? cycleId || null : null,
        paymentMethod,
        affectsCashflow: flags.affectsCashflow,
        affectsPlotCost: flags.affectsPlotCost,
        attachmentIds,
      };
      await db.transactions.put(tx);
      setTitle("");
      setAmount("");
      setAttachmentIds([]);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const availableCycles = (cycles ?? []).filter((c) => !plotId || c.plotId === plotId);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDate(getTodayIso());
          setOpen(true);
        }}
        style={{ boxShadow: "var(--shadow-float)" }}
        className="no-print btn-field btn-primary fixed bottom-[94px] right-4 z-40 h-12 px-5 text-sm font-semibold sm:bottom-[104px] sm:right-6 lg:bottom-8 lg:right-8"
        aria-label="จด"
      >
        <Plus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
        <span>จด</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="จดรายจ่าย"
        subtitle="เลือกปุ่มลัดที่ใช้บ่อย หรือพูดภาษาไทยเพื่อบันทึกทันที"
      >
        <form onSubmit={handleSave} className="space-y-3">
          {(presets ?? []).length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Zap aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                <span>ปุ่มลัดที่ใช้บ่อย</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(presets ?? []).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="btn-field btn-secondary !min-h-0 h-9 px-3 text-xs"
                  >
                    {p.label} ({p.defaultAmount.toLocaleString("th-TH")} บ.)
                  </button>
                ))}
              </div>
            </div>
          )}

          <PrecisionField
            label="รายการ *"
            type="text"
            required
            clearable
            numeric={false}
            placeholder="ค่าน้ำมันตัดหญ้า, ซื้อสายยาง"
            value={title}
            onChange={setTitle}
            rightLabel={
              <ThaiVoiceInputButton
                onTranscript={(text) => setTitle((prev) => (prev ? `${prev} ${text}` : text))}
              />
            }
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PrecisionField
              label="จำนวนเงิน *"
              unit="บาท"
              type="number"
              required
              min={1}
              large
              value={amount}
              onChange={setAmount}
            />
            <ThaiDateInput
              value={date}
              onChange={setDate}
              calendarMode={profile?.calendarMode ?? "BE"}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PrecisionSelect
              label="หมวดหมู่"
              value={category}
              onChange={(val) => setCategory(val as CostCategory)}
              options={Object.entries(COST_CATEGORY_LABELS)
                .filter(([k]) => k !== "harvest_sale")
                .map(([key, label]) => ({ value: key, label }))}
            />
            <PrecisionSelect
              label="วิธีจ่ายเงิน"
              value={paymentMethod}
              onChange={(val) => setPaymentMethod(val as PaymentMethod)}
              options={[
                { value: "cash", label: "เงินสด" },
                { value: "transfer", label: "โอนเงิน / พร้อมเพย์" },
                { value: "credit_shop", label: "เซ็นเงินเชื่อร้านเกษตร" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <PrecisionSelect
              label="ลงแปลงไหน"
              className={plotId ? "" : "sm:col-span-2"}
              value={plotId}
              onChange={(nextPlot) => {
                setPlotId(nextPlot);
                const firstCyc = (cycles ?? []).find((c) => c.plotId === nextPlot);
                setCycleId(firstCyc?.id ?? "");
              }}
              options={[
                { value: "", label: "ค่าใช้จ่ายส่วนกลางฟาร์ม (ปันส่วนตามพื้นที่)" },
                ...(plots ?? []).map((p) => ({ value: p.id, label: p.name })),
              ]}
            />

            {plotId && (
              <PrecisionSelect
                label="รอบปลูก/รุ่นเก็บเกี่ยว"
                value={cycleId}
                onChange={setCycleId}
                options={[
                  { value: "", label: "ไม่ระบุรอบ (ลงแปลง)" },
                  ...availableCycles.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            )}
          </div>

          <PhotoAttachmentPicker attachmentIds={attachmentIds} onChange={setAttachmentIds} />

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="btn-field btn-secondary">
              ยกเลิก
            </button>
            <button type="submit" disabled={saving} className="btn-field btn-primary px-6">
              {saving ? "กำลังบันทึก..." : "บันทึกรายจ่าย"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
