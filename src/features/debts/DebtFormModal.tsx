"use client";

import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Debt, DebtType } from "@/db/types";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface DebtFormModalProps {
  open: boolean;
  onClose: () => void;
}

export function DebtFormModal({ open, onClose }: DebtFormModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const cycles = useSafeLiveQuery(
    async () => (await db.cycles.toArray()).filter((c) => isNotDeleted(c) && c.status !== "closed"),
    [],
    []
  );

  const [creditorName, setCreditorName] = useState("");
  const [debtType, setDebtType] = useState<DebtType>("ag_shop_credit");
  const [title, setTitle] = useState("");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [annualInterestRate, setAnnualInterestRate] = useState("0");
  const [startDate, setStartDate] = useState(getTodayIso());
  const [dueDate, setDueDate] = useState("");
  const [dueAfterCycleId, setDueAfterCycleId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setCreditorName("");
    setDebtType("ag_shop_credit");
    setTitle("");
    setPrincipalAmount("");
    setAnnualInterestRate("0");
    setStartDate(getTodayIso());
    setDueDate("");
    setDueAfterCycleId("");
    setNotes("");
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const principal = Number(principalAmount);
    if (!creditorName.trim() || !title.trim() || !Number.isFinite(principal) || principal <= 0) return;

    const record: Debt = {
      ...createMeta(),
      creditorName: creditorName.trim(),
      debtType,
      title: title.trim(),
      principalAmount: Math.round(principal * 100) / 100,
      remainingPrincipal: Math.round(principal * 100) / 100,
      annualInterestRate: Math.max(0, Number(annualInterestRate) || 0),
      startDate,
      dueDate: dueDate || null,
      dueAfterCycleId: dueAfterCycleId || null,
      status: "open",
      notes: notes.trim() || undefined,
    };

    await db.debts.put(record);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="เพิ่มรายการเงินเชื่อ / สินเชื่อ ธ.ก.ส."
      subtitle="บันทึกรายการเซ็นร้านปุ๋ย-ยา หรือเงินกู้เพื่อติดตามดอกเบี้ยและกำหนดชำระ"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ประเภทหนี้สิน</label>
            <select
              value={debtType}
              onChange={(e) => {
                const next = e.target.value as DebtType;
                setDebtType(next);
                if (next === "baac_loan" && annualInterestRate === "0") setAnnualInterestRate("6.5");
                if (next === "ag_shop_credit") setAnnualInterestRate("0");
              }}
              className="input-sunlit"
            >
              <option value="ag_shop_credit">เงินเชื่อร้านปุ๋ย-ยา</option>
              <option value="baac_loan">สินเชื่อ ธ.ก.ส.</option>
              <option value="cooperative">สหกรณ์การเกษตร</option>
              <option value="personal_credit">เงินทุนหมุนเวียนอื่นๆ</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อเจ้าหนี้ / ร้านค้า *</label>
            <input
              type="text"
              required
              placeholder="เช่น ร้านเจ๊พร การเกษตร, ธ.ก.ส."
              value={creditorName}
              onChange={(e) => setCreditorName(e.target.value)}
              className="input-sunlit"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">รายการ *</label>
          <input
            type="text"
            required
            placeholder="เช่น ค่าปุ๋ยรอบแรก, ทุนหมุนเวียนสวนทุเรียน"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-sunlit"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ยอดเงินต้น (บาท) *</label>
            <input
              type="number"
              required
              min={1}
              step="0.01"
              value={principalAmount}
              onChange={(e) => setPrincipalAmount(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ดอกเบี้ย (% ต่อปี)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={annualInterestRate}
              onChange={(e) => setAnnualInterestRate(e.target.value)}
              className="input-sunlit"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ThaiDateInput
            label="วันที่เริ่มกู้/เซ็น"
            value={startDate}
            onChange={setStartDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
          <ThaiDateInput
            label="กำหนดวันชำระ (ไม่บังคับ)"
            value={dueDate}
            onChange={setDueDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">ผูกเงื่อนไข &ldquo;จ่ายหลังเกี่ยว&rdquo; กับรอบปลูก</label>
          <select
            value={dueAfterCycleId}
            onChange={(e) => setDueAfterCycleId(e.target.value)}
            className="input-sunlit"
          >
            <option value="">ไม่ผูกกับรอบปลูก</option>
            {(cycles ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold">หมายเหตุ</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-sunlit"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            บันทึกยอดหนี้
          </button>
        </div>
      </form>
    </Modal>
  );
}
