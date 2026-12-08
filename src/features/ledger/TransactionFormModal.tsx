"use client";

import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type {
  CostCategory,
  Debt,
  LedgerScope,
  PaymentMethod,
  Transaction,
  TransactionType,
} from "@/db/types";
import { COST_CATEGORY_LABELS, resolveLedgerFlags } from "@/domain/costing";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { PhotoAttachmentPicker } from "@/components/ui/PhotoAttachmentPicker";
import { PrecisionField } from "@/components/ui/PrecisionField";
import { PrecisionSelect } from "@/components/ui/PrecisionSelect";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";
import { ThaiVoiceInputButton } from "@/components/ui/ThaiVoiceInputButton";

export interface TransactionPrefill {
  type?: TransactionType;
  category?: CostCategory;
  title?: string;
  amount?: number;
  plotId?: string | null;
  cycleId?: string | null;
  notes?: string;
}

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTx?: Transaction | null;
  prefill?: TransactionPrefill | null;
}

export function TransactionFormModal({
  open,
  onClose,
  editingTx,
  prefill,
}: TransactionFormModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);

  const [type, setType] = useState<TransactionType>("expense");
  const [date, setDate] = useState(getTodayIso());
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<CostCategory>("fertilizer");
  const [plotId, setPlotId] = useState<string>("");
  const [cycleId, setCycleId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [creditorName, setCreditorName] = useState("ร้านปุ๋ย-ยาใกล้บ้าน");
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setType(editingTx.type);
      setDate(editingTx.date);
      setTitle(editingTx.title);
      setAmount(String(editingTx.amount));
      setCategory(editingTx.category);
      setPlotId(editingTx.plotId ?? "");
      setCycleId(editingTx.cycleId ?? "");
      setPaymentMethod(editingTx.paymentMethod);
      setAttachmentIds(editingTx.attachmentIds ?? []);
      setNotes(editingTx.notes ?? "");
    } else {
      setType(prefill?.type ?? "expense");
      setDate(getTodayIso());
      setTitle(prefill?.title ?? "");
      setAmount(prefill?.amount ? String(prefill.amount) : "");
      setCategory(prefill?.category ?? "fertilizer");
      setPlotId(prefill?.plotId ?? "");
      setCycleId(prefill?.cycleId ?? "");
      setPaymentMethod("cash");
      setCreditorName("ร้านปุ๋ย-ยาใกล้บ้าน");
      setAttachmentIds([]);
      setNotes(prefill?.notes ?? "");
    }
  }, [open, editingTx, prefill]);

  const availableCycles = (cycles ?? []).filter((c) => !plotId || c.plotId === plotId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numAmount) || numAmount <= 0) return;

    const ledgerScope: LedgerScope = plotId ? "plot_direct" : "farm_overhead";
    const flags = resolveLedgerFlags(ledgerScope, paymentMethod);

    let debtId: string | null = editingTx?.debtId ?? null;
    if (!editingTx && type === "expense" && (paymentMethod === "credit_shop" || paymentMethod === "baac_credit")) {
      const debt: Debt = {
        ...createMeta(),
        creditorName: creditorName.trim() || "ร้านค้าเกษตร",
        debtType: paymentMethod === "baac_credit" ? "baac_loan" : "ag_shop_credit",
        title: title.trim(),
        principalAmount: Math.round(numAmount * 100) / 100,
        remainingPrincipal: Math.round(numAmount * 100) / 100,
        annualInterestRate: paymentMethod === "baac_credit" ? 6.5 : 0,
        startDate: date,
        dueAfterCycleId: cycleId || null,
        status: "open",
        notes: "สร้างอัตโนมัติจากการบันทึกบัญชีเงินเชื่อ",
      };
      await db.debts.put(debt);
      debtId = debt.id;
    }

    const record: Transaction = editingTx
      ? touchMeta({
          ...editingTx,
          date,
          type,
          ledgerScope,
          category: type === "income" && category === "fertilizer" ? "harvest_sale" : category,
          title: title.trim(),
          amount: Math.round(numAmount * 100) / 100,
          plotId: plotId || null,
          cycleId: plotId ? cycleId || null : null,
          paymentMethod,
          affectsCashflow: flags.affectsCashflow,
          affectsPlotCost: flags.affectsPlotCost,
          attachmentIds,
          notes: notes.trim() || undefined,
        })
      : {
          ...createMeta(),
          date,
          type,
          ledgerScope,
          category: type === "income" && category !== "harvest_sale" ? "harvest_sale" : category,
          title: title.trim(),
          amount: Math.round(numAmount * 100) / 100,
          plotId: plotId || null,
          cycleId: plotId ? cycleId || null : null,
          paymentMethod,
          affectsCashflow: flags.affectsCashflow,
          affectsPlotCost: flags.affectsPlotCost,
          debtId,
          attachmentIds,
          notes: notes.trim() || undefined,
        };

    await db.transactions.put(record);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTx ? "แก้ไขรายการบัญชี" : "บันทึกรายรับ / รายจ่าย"}
      subtitle="ระบบแยกกระแสเงินสดกับต้นทุนแปลงอัตโนมัติ ป้องกันการนับซ้ำ"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Segmented Expense / Income Control */}
        <div className="grid grid-cols-2 gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-1">
          <button
            type="button"
            onClick={() => setType("expense")}
            className={`h-9 cursor-pointer rounded-full px-3 text-xs font-medium transition-colors ${
              type === "expense"
                ? "bg-[var(--semantic-negative-soft)] text-[var(--semantic-negative)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            รายจ่าย / ต้นทุน
          </button>
          <button
            type="button"
            onClick={() => {
              setType("income");
              setCategory("harvest_sale");
            }}
            className={`h-9 cursor-pointer rounded-full px-3 text-xs font-medium transition-colors ${
              type === "income"
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            รายรับ
          </button>
        </div>

        <PrecisionField
          label="ชื่อรายการ *"
          type="text"
          required
          clearable
          numeric={false}
          placeholder="เช่น ปุ๋ยยูเรีย 2 กระสอบ, ค่ารถไถ, ขายผลผลิต"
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
            min={0.01}
            large
            value={amount}
            onChange={setAmount}
          />
          <ThaiDateInput
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PrecisionSelect
            label="หมวดหมู่"
            value={category}
            onChange={(val) => setCategory(val as CostCategory)}
            options={Object.entries(COST_CATEGORY_LABELS).map(([k, lbl]) => ({
              value: k,
              label: lbl,
            }))}
          />
          <PrecisionSelect
            label="ช่องทางจ่าย / รับเงิน"
            value={paymentMethod}
            onChange={(val) => setPaymentMethod(val as PaymentMethod)}
            options={[
              { value: "cash", label: "เงินสด" },
              { value: "transfer", label: "โอนเงิน / พร้อมเพย์" },
              ...(type === "expense"
                ? [
                    { value: "credit_shop", label: "เซ็นเงินเชื่อร้านเกษตร (จ่ายทีหลัง)" },
                    { value: "baac_credit", label: "ใช้วงเงิน ธ.ก.ส. / สหกรณ์" },
                  ]
                : []),
            ]}
          />
        </div>

        {!editingTx && type === "expense" && (paymentMethod === "credit_shop" || paymentMethod === "baac_credit") && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] p-3">
            <PrecisionField
              label="ชื่อร้านเจ้าหนี้ / สาขา ธ.ก.ส. (สร้างรายการหนี้อัตโนมัติ)"
              type="text"
              clearable
              numeric={false}
              value={creditorName}
              onChange={setCreditorName}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PrecisionSelect
            label="ผูกกับแปลง"
            className={plotId ? "" : "sm:col-span-2"}
            value={plotId}
            onChange={(nextP) => {
              setPlotId(nextP);
              const firstC = (cycles ?? []).find((c) => c.plotId === nextP && c.status !== "closed");
              setCycleId(firstC?.id ?? "");
            }}
            options={[
              { value: "", label: "ส่วนกลางฟาร์ม (ปันส่วนตามพื้นที่)" },
              ...(plots ?? []).map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          {plotId && (
            <PrecisionSelect
              label="รอบปลูก / รุ่นเก็บเกี่ยว"
              value={cycleId}
              onChange={setCycleId}
              options={[
                { value: "", label: "ไม่ระบุรอบ (ลงระดับแปลง)" },
                ...availableCycles.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          )}
        </div>

        <PhotoAttachmentPicker attachmentIds={attachmentIds} onChange={setAttachmentIds} />

        <PrecisionField
          label="หมายเหตุ"
          type="text"
          clearable
          numeric={false}
          value={notes}
          onChange={setNotes}
          placeholder="รายละเอียดเพิ่มเติม..."
        />

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="btn-field btn-secondary"
          >
            ยกเลิก
          </button>
          <button type="submit" className="btn-field btn-primary px-6">
            {editingTx ? "บันทึกการแก้ไข" : "บันทึกรายการ"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
