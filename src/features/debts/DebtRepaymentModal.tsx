"use client";

import { useEffect, useState } from "react";
import { createMeta, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Debt, DebtPayment, Transaction } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateDebtRepayment, estimateAccruedInterest } from "@/domain/debtMath";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface DebtRepaymentModalProps {
  open: boolean;
  onClose: () => void;
  debt: Debt | null;
}

export function DebtRepaymentModal({ open, onClose, debt }: DebtRepaymentModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [date, setDate] = useState(getTodayIso());
  const [principalPaid, setPrincipalPaid] = useState("");
  const [interestPaid, setInterestPaid] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("transfer");
  const [countInterestAsCost, setCountInterestAsCost] = useState(true);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open || !debt) return;
    const today = getTodayIso();
    setDate(today);
    setPrincipalPaid(String(debt.remainingPrincipal));
    const estInt = estimateAccruedInterest(
      debt.remainingPrincipal,
      debt.annualInterestRate,
      debt.startDate,
      today
    );
    setInterestPaid(String(estInt));
    setPaymentMethod("transfer");
    setCountInterestAsCost(true);
    setNotes("");
  }, [open, debt]);

  if (!debt) return null;

  const pPaid = Number(principalPaid) || 0;
  const iPaid = Number(interestPaid) || 0;
  const preview = calculateDebtRepayment(debt.remainingPrincipal, pPaid, iPaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (preview.totalPaid <= 0) return;

    await db.transaction("rw", [db.debts, db.debtPayments, db.transactions], async () => {
      const txIds: string[] = [];

      if (preview.principalPaid > 0) {
        const principalFlags = resolveLedgerFlags("debt_repayment", paymentMethod, false);
        const principalTx: Transaction = {
          ...createMeta(),
          date,
          type: "expense",
          ledgerScope: "debt_repayment",
          category: "other",
          title: `ชำระเงินต้น: ${debt.creditorName} (${debt.title})`,
          amount: preview.principalPaid,
          paymentMethod,
          affectsCashflow: principalFlags.affectsCashflow,
          affectsPlotCost: principalFlags.affectsPlotCost, // false: prevent double-counting!
          debtId: debt.id,
          attachmentIds: [],
          notes: notes.trim() || undefined,
        };
        await db.transactions.put(principalTx);
        txIds.push(principalTx.id);
      }

      if (preview.interestPaid > 0) {
        const intFlags = resolveLedgerFlags("debt_repayment", paymentMethod, countInterestAsCost);
        const intTx: Transaction = {
          ...createMeta(),
          date,
          type: "expense",
          ledgerScope: countInterestAsCost ? "farm_overhead" : "debt_repayment",
          category: "interest_fee",
          title: `จ่ายดอกเบี้ย: ${debt.creditorName}`,
          amount: preview.interestPaid,
          paymentMethod,
          affectsCashflow: intFlags.affectsCashflow,
          affectsPlotCost: intFlags.affectsPlotCost,
          debtId: debt.id,
          attachmentIds: [],
        };
        await db.transactions.put(intTx);
        txIds.push(intTx.id);
      }

      const payment: DebtPayment = {
        ...createMeta(),
        debtId: debt.id,
        date,
        principalPaid: preview.principalPaid,
        interestPaid: preview.interestPaid,
        totalPaid: preview.totalPaid,
        paymentMethod,
        transactionId: txIds[0] ?? "",
        notes: notes.trim() || undefined,
      };
      await db.debtPayments.put(payment);

      await db.debts.put(
        touchMeta({
          ...debt,
          remainingPrincipal: preview.remainingPrincipalAfter,
          status: preview.newStatus,
        })
      );
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`ชำระหนี้: ${debt.creditorName}`}
      subtitle={`ยอดเงินต้นคงเหลือ ${formatBaht(debt.remainingPrincipal)} บาท (เงินต้นไม่นับต้นทุนซ้ำ)`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ชำระเงินต้น (บาท)</label>
            <input
              type="number"
              min={0}
              max={debt.remainingPrincipal}
              step="0.01"
              value={principalPaid}
              onChange={(e) => setPrincipalPaid(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ชำระดอกเบี้ย (บาท)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={interestPaid}
              onChange={(e) => setInterestPaid(e.target.value)}
              className="input-sunlit"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ThaiDateInput
            label="วันที่ชำระ"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
          <div>
            <label className="mb-1 block text-sm font-semibold">ช่องทางจ่าย</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "cash" | "transfer")}
              className="input-sunlit"
            >
              <option value="transfer">โอนเงิน</option>
              <option value="cash">เงินสด</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={countInterestAsCost}
            onChange={(e) => setCountInterestAsCost(e.target.checked)}
            className="h-5 w-5 accent-[var(--accent)]"
          />
          <span>นับส่วนดอกเบี้ยเป็นค่าใช้จ่ายส่วนกลางของฟาร์ม</span>
        </label>

        <div className="rounded-xl bg-[var(--bg-raised)] p-3 text-sm">
          <div className="flex justify-between">
            <span>ยอดเงินที่จ่ายออกจากกระเป๋ารวม:</span>
            <strong className="text-[var(--semantic-negative)]">{formatBaht(preview.totalPaid, true)} บาท</strong>
          </div>
          <div className="mt-1 flex justify-between">
            <span>เงินต้นคงเหลือหลังจ่าย:</span>
            <strong className="text-[var(--accent)]">{formatBaht(preview.remainingPrincipalAfter, true)} บาท</strong>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            ยืนยันการชำระหนี้
          </button>
        </div>
      </form>
    </Modal>
  );
}
