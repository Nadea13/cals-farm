"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { PhotoAttachmentPicker } from "@/components/ui/PhotoAttachmentPicker";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";
import { createMeta, isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { HarvestSale, Transaction, WeightUnit } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import {
  calculateHarvestSale,
  convertWeightToKg,
  getShareRecipientLabel,
  resolveEffectiveProfitShareRule,
} from "@/domain/harvestMath";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";

interface HarvestSaleModalProps {
  open: boolean;
  onClose: () => void;
}

const WEIGHT_UNIT_OPTIONS: { value: WeightUnit; label: string }[] = [
  { value: "kg", label: "กิโลกรัม (กก.)" },
  { value: "ton", label: "ตัน (1,000 กก.)" },
  { value: "kwian", label: "เกวียน (1,000 กก.)" },
];

const PAYMENT_RECEIVED_OPTIONS: { value: "cash" | "transfer" | "pending"; label: string }[] = [
  { value: "transfer", label: "โอนเข้าบัญชีแล้ว" },
  { value: "cash", label: "รับเงินสดแล้ว" },
  { value: "pending", label: "รอโอน (ค้างรับจากล้ง)" },
];

export function HarvestSaleModal({ open, onClose }: HarvestSaleModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(
    async () => (await db.plots.toArray()).filter((p) => isNotDeleted(p) && p.isActive),
    [],
    []
  );
  const cycles = useSafeLiveQuery(
    async () => (await db.cycles.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [date, setDate] = useState(getTodayIso());
  const [plotId, setPlotId] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [gradeOrVariety, setGradeOrVariety] = useState("มาตรฐาน / เกรดรวม");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [grossWeightInput, setGrossWeightInput] = useState("1000");
  const [deductionKgInput, setDeductionKgInput] = useState("0");
  const [pricePerKgInput, setPricePerKgInput] = useState("14");
  const [transportCostInput, setTransportCostInput] = useState("0");
  const [brokerFeeInput, setBrokerFeeInput] = useState("0");
  const [otherDeductionInput, setOtherDeductionInput] = useState("0");
  const [paymentReceived, setPaymentReceived] = useState<"cash" | "transfer" | "pending">("transfer");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setDate(getTodayIso());
    const fp = (plots ?? [])[0];
    setPlotId(fp?.id ?? "");
    const fc =
      (cycles ?? []).find((c) => c.plotId === fp?.id && c.status !== "closed") ??
      (cycles ?? []).find((c) => c.plotId === fp?.id) ??
      (cycles ?? [])[0];
    setCycleId(fc?.id ?? "");
    if (fc) setPricePerKgInput(String(fc.targetPricePerKg || 14));
    setBuyerName("");
    setGradeOrVariety("มาตรฐาน / เกรดรวม");
    setWeightUnit("kg");
    setGrossWeightInput("1000");
    setDeductionKgInput("0");
    setTransportCostInput("0");
    setBrokerFeeInput("0");
    setOtherDeductionInput("0");
    setPaymentReceived("transfer");
    setAttachmentIds([]);
    setNotes("");
  }, [open, plots, cycles]);

  const availableCycles = (cycles ?? []).filter((c) => c.plotId === plotId);
  const selectedPlot = (plots ?? []).find((p) => p.id === plotId);
  const selectedCycle = (cycles ?? []).find((c) => c.id === cycleId);
  const effectiveShareRule = resolveEffectiveProfitShareRule(
    selectedCycle?.profitShareRule,
    selectedPlot
  );
  const shareRecipientLabel = getShareRecipientLabel(effectiveShareRule?.shareWith);

  const cycleDirectCost = (transactions ?? [])
    .filter((t) => t.cycleId === cycleId && t.affectsPlotCost && t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const grossWeightKg = convertWeightToKg(Number(grossWeightInput) || 0, weightUnit);
  const calc = calculateHarvestSale({
    grossWeightKg,
    moistureOrTareDeductionKg: Number(deductionKgInput) || 0,
    pricePerKg: Number(pricePerKgInput) || 0,
    transportCost: Number(transportCostInput) || 0,
    brokerFee: Number(brokerFeeInput) || 0,
    otherDeduction: Number(otherDeductionInput) || 0,
    profitShareRule: effectiveShareRule,
    cycleDirectCostForShare: cycleDirectCost,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plotId || !cycleId || !buyerName.trim() || calc.netWeightKg <= 0) return;

    await db.transaction("rw", [db.harvestSales, db.transactions], async () => {
      const saleId = createMeta().id;
      let txId: string | null = null;

      if (paymentReceived !== "pending" && calc.netFarmerRevenue > 0) {
        const flags = resolveLedgerFlags("plot_direct", paymentReceived);
        const tx: Transaction = {
          ...createMeta(),
          date,
          type: "income",
          ledgerScope: "plot_direct",
          category: "harvest_sale",
          title: `ขายผลผลิต (${buyerName.trim()}) ${calc.netWeightKg.toLocaleString("th-TH")} กก.`,
          amount: calc.netFarmerRevenue,
          plotId,
          cycleId,
          paymentMethod: paymentReceived,
          affectsCashflow: flags.affectsCashflow,
          affectsPlotCost: flags.affectsPlotCost,
          harvestSaleId: saleId,
          attachmentIds,
          notes: notes.trim() || undefined,
        };
        await db.transactions.put(tx);
        txId = tx.id;
      }

      const sale: HarvestSale = {
        ...createMeta(saleId),
        date,
        plotId,
        cycleId,
        buyerName: buyerName.trim(),
        gradeOrVariety: gradeOrVariety.trim() || "มาตรฐาน",
        grossWeightKg,
        moistureOrTareDeductionKg: Math.max(0, Number(deductionKgInput) || 0),
        netWeightKg: calc.netWeightKg,
        pricePerKg: Math.max(0, Number(pricePerKgInput) || 0),
        grossRevenue: calc.grossRevenue,
        transportCost: Math.max(0, Number(transportCostInput) || 0),
        brokerFee: Math.max(0, Number(brokerFeeInput) || 0),
        otherDeduction: Math.max(0, Number(otherDeductionInput) || 0),
        landownerShareAmount: calc.landownerShareAmount,
        shareRecipient: effectiveShareRule?.enabled
          ? (effectiveShareRule.shareWith ?? "landowner")
          : undefined,
        netFarmerRevenue: calc.netFarmerRevenue,
        paymentReceived,
        transactionId: txId,
        attachmentIds,
        notes: notes.trim() || undefined,
      };
      await db.harvestSales.put(sale);
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="บันทึกขายผลผลิต"
      subtitle="หักความชื้น/สิ่งเจือปน ค่าขนส่ง นายหน้า และคำนวณแบ่งผลผลิตเจ้าของที่/ลูกจ้างอัตโนมัติ"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">แปลง *</label>
            <SelectDropdown
              ariaLabel="แปลง"
              value={plotId}
              placeholder="เลือกแปลง"
              onChange={(nextPlotId) => {
                setPlotId(nextPlotId);
                const fc =
                  (cycles ?? []).find((c) => c.plotId === nextPlotId && c.status !== "closed") ??
                  (cycles ?? []).find((c) => c.plotId === nextPlotId);
                setCycleId(fc?.id ?? "");
                if (fc) setPricePerKgInput(String(fc.targetPricePerKg || 14));
              }}
              options={(plots ?? []).map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">รอบปลูก *</label>
            <SelectDropdown
              ariaLabel="รอบปลูก"
              value={cycleId}
              placeholder={availableCycles.length === 0 ? "ยังไม่มีรอบปลูกในแปลงนี้" : "เลือกรอบปลูก"}
              disabled={availableCycles.length === 0}
              onChange={(nextCycleId) => {
                setCycleId(nextCycleId);
                const fc = (cycles ?? []).find((c) => c.id === nextCycleId);
                if (fc) setPricePerKgInput(String(fc.targetPricePerKg || 14));
              }}
              options={availableCycles.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">ผู้รับซื้อ / ล้ง / โรงสี *</label>
            <input
              type="text"
              required
              placeholder="เช่น ล้งเฮียชัย, โรงสีท่าช้าง"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">เกรด / ความชื้น</label>
            <input
              type="text"
              value={gradeOrVariety}
              onChange={(e) => setGradeOrVariety(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <ThaiDateInput
            label="วันที่ขาย"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">หน่วยชั่งน้ำหนัก</label>
            <SelectDropdown
              ariaLabel="หน่วยชั่งน้ำหนัก"
              value={weightUnit}
              onChange={(val) => setWeightUnit(val as WeightUnit)}
              options={WEIGHT_UNIT_OPTIONS}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">น้ำหนักชั่งรวม ({weightUnit})</label>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={grossWeightInput}
              onChange={(e) => setGrossWeightInput(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">หักความชื้น/เข่ง (กก.)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={deductionKgInput}
              onChange={(e) => setDeductionKgInput(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">ราคาขาย (บ./กก.)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={pricePerKgInput}
              onChange={(e) => setPricePerKgInput(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">ค่าขนส่ง (บ.)</label>
            <input
              type="number"
              min={0}
              value={transportCostInput}
              onChange={(e) => setTransportCostInput(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">ค่านายหน้า/ค่าวัด (บ.)</label>
            <input
              type="number"
              min={0}
              value={brokerFeeInput}
              onChange={(e) => setBrokerFeeInput(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">หักอื่นๆ (บ.)</label>
            <input
              type="number"
              min={0}
              value={otherDeductionInput}
              onChange={(e) => setOtherDeductionInput(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">การรับเงิน</label>
            <SelectDropdown
              ariaLabel="การรับเงิน"
              value={paymentReceived}
              onChange={(val) => setPaymentReceived(val as "cash" | "transfer" | "pending")}
              options={PAYMENT_RECEIVED_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl bg-[var(--bg-raised)] p-4 text-sm">
          <div className="flex justify-between">
            <span>น้ำหนักสุทธิ:</span>
            <strong className="font-mono-num">{calc.netWeightKg.toLocaleString("th-TH")} กก.</strong>
          </div>
          <div className="flex justify-between">
            <span>ยอดขายก่อนหัก:</span>
            <strong className="font-mono-num">{formatBaht(calc.grossRevenue)} บาท</strong>
          </div>
          <div className="flex justify-between text-[var(--semantic-negative)]">
            <span>หักค่าขนส่ง/นายหน้า/อื่นๆ:</span>
            <strong className="font-mono-num">-{formatBaht(calc.totalSellingExpenses)} บาท</strong>
          </div>
          {effectiveShareRule?.enabled && (
            <div className="flex justify-between text-[var(--semantic-warning)]">
              <span>
                ส่วนแบ่ง{shareRecipientLabel} ({effectiveShareRule.landownerPercent}%):
              </span>
              <strong className="font-mono-num">-{formatBaht(calc.landownerShareAmount)} บาท</strong>
            </div>
          )}
          <div className="flex justify-between border-t border-[var(--border-hairline)] pt-1.5 text-base font-semibold text-[var(--accent)]">
            <span>รายรับสุทธิเข้าฟาร์ม:</span>
            <span className="font-mono-num">{formatBaht(calc.netFarmerRevenue)} บาท</span>
          </div>
        </div>

        <PhotoAttachmentPicker attachmentIds={attachmentIds} onChange={setAttachmentIds} label="แนบใบบิลล้ง/โรงสี" />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={!plotId || !cycleId}
            className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)] disabled:opacity-50"
          >
            บันทึกการขาย
          </button>
        </div>
      </form>
    </Modal>
  );
}
