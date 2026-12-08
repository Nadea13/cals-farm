"use client";

import { useEffect, useState } from "react";
import { createMeta, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { LaborLog, Transaction, Worker } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateWageSettlement } from "@/domain/laborMath";
import { formatBaht } from "@/domain/money";
import { formatThaiDate, getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";
import type { LineCardData } from "@/components/share/LineSummaryCardModal";

interface SettlementModalProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  unpaidLogs: LaborLog[];
  onSettledShowSlip: (card: LineCardData) => void;
}

export function SettlementModal({
  open,
  onClose,
  worker,
  unpaidLogs,
  onSettledShowSlip,
}: SettlementModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [date, setDate] = useState(getTodayIso());
  const [deductAdvanceInput, setDeductAdvanceInput] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("cash");

  const totalGross = unpaidLogs.reduce((s, l) => s + l.grossWage, 0);

  useEffect(() => {
    if (!open || !worker) return;
    setDate(getTodayIso());
    const auto = calculateWageSettlement(totalGross, worker.currentAdvanceBalance);
    setDeductAdvanceInput(String(auto.advanceDeducted));
    setPaymentMethod("cash");
  }, [open, worker, totalGross]);

  if (!worker) return null;

  const settlement = calculateWageSettlement(
    totalGross,
    worker.currentAdvanceBalance,
    Number(deductAdvanceInput) || 0
  );

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unpaidLogs.length === 0) return;

    await db.transaction("rw", [db.workers, db.laborLogs, db.transactions], async () => {
      // Group unpaid logs by plotId+cycleId so plot cost goes accurately to each plot
      let remainingAdvanceToDistribute = settlement.advanceDeducted;

      for (const log of unpaidLogs) {
        const deductHere = Math.min(log.grossWage, remainingAdvanceToDistribute);
        remainingAdvanceToDistribute = Math.max(0, remainingAdvanceToDistribute - deductHere);
        const cashPaidHere = Math.max(0, log.grossWage - deductHere);

        const flags = resolveLedgerFlags(log.plotId ? "plot_direct" : "farm_overhead", paymentMethod);
        const tx: Transaction = {
          ...createMeta(),
          date,
          type: "expense",
          ledgerScope: log.plotId ? "plot_direct" : "farm_overhead",
          category: "labor_wage",
          title: `จ่ายค่าแรง ${worker.nickname || worker.name}: ${log.workDescription}`,
          amount: log.grossWage,
          plotId: log.plotId ?? null,
          cycleId: log.plotId ? log.cycleId ?? null : null,
          paymentMethod,
          // Full grossWage affectsPlotCost; cashflow reflects netPaid here
          affectsCashflow: cashPaidHere > 0 ? flags.affectsCashflow : false,
          affectsPlotCost: flags.affectsPlotCost,
          laborLogId: log.id,
          attachmentIds: [],
          notes:
            deductHere > 0
              ? `ค่าแรง ${formatBaht(log.grossWage)} หักเบิกล่วงหน้า ${formatBaht(deductHere)} จ่ายจริง ${formatBaht(cashPaidHere)} บ.`
              : undefined,
        };

        // Keep exact cashflow amount accurate if partially offset by advance
        if (deductHere > 0 && cashPaidHere > 0) {
          // Record plot cost as full grossWage (non-cashflow) and net cashflow separately?
          // Wait: spec rule 8 allows keeping grossWage on plotCost; if cashPaidHere != grossWage,
          // splitting into cost entry + cashflow adjustment preserves both totals 100%!
          await db.transactions.put({
            ...tx,
            affectsCashflow: false,
            affectsPlotCost: true,
          });
          await db.transactions.put({
            ...createMeta(),
            date,
            type: "expense",
            ledgerScope: "labor_advance",
            category: "labor_wage",
            title: `เงินสดจ่ายปิดยอดค่าแรง (${worker.nickname || worker.name})`,
            amount: cashPaidHere,
            plotId: null,
            cycleId: null,
            paymentMethod,
            affectsCashflow: true,
            affectsPlotCost: false,
            laborLogId: log.id,
            attachmentIds: [],
          });
        } else {
          await db.transactions.put(tx);
        }

        await db.laborLogs.put(
          touchMeta({
            ...log,
            advanceDeducted: deductHere,
            netPaid: cashPaidHere,
            paymentStatus: "paid",
            transactionId: tx.id,
          })
        );
      }

      await db.workers.put(
        touchMeta({
          ...worker,
          currentAdvanceBalance: settlement.advanceRemainingAfter,
        })
      );
    });

    const calMode = profile?.calendarMode ?? "BE";
    const lines = [
      `👷 สลิปจ่ายค่าแรง: ${worker.name}`,
      `📅 วันที่จ่าย: ${formatThaiDate(date, calMode)}`,
      `📋 จำนวนงานที่เคลียร์: ${unpaidLogs.length} รายการ`,
      `💵 ค่าแรงรวม: ${formatBaht(settlement.grossWage)} บาท`,
      `➖ หักเบิกล่วงหน้า: ${formatBaht(settlement.advanceDeducted)} บาท`,
      `✅ ยอดรับเงินสุทธิ: ${formatBaht(settlement.netPaid)} บาท`,
      `📌 ค้างเบิกล่วงหน้าคงเหลือ: ${formatBaht(settlement.advanceRemainingAfter)} บาท`,
    ];

    onClose();
    onSettledShowSlip({
      badge: "สลิปจ่ายค่าแรงคนงาน",
      title: worker.name,
      subtitle: `วันที่ ${formatThaiDate(date, calMode)} • ${unpaidLogs.length} รายการงาน`,
      rows: [
        { label: "ค่าแรงรวมทั้งหมด", value: `${formatBaht(settlement.grossWage)} บาท` },
        { label: "หักเงินเบิกล่วงหน้า", value: `-${formatBaht(settlement.advanceDeducted)} บาท`, highlight: "amber" },
        { label: "ยอดจ่ายเงินสด/โอนสุทธิ", value: `${formatBaht(settlement.netPaid)} บาท`, highlight: "green" },
        { label: "ยอดเบิกล่วงหน้าคงค้าง", value: `${formatBaht(settlement.advanceRemainingAfter)} บาท` },
      ],
      footerNote: "ขอบคุณที่ร่วมงานกันครับ • Cals Farm",
      plainText: lines.join("\n"),
      fileName: `สลิปค่าแรง-${worker.name}`,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`จ่ายปิดยอดค่าแรง: ${worker.name}`}
      subtitle={`ค้างจ่าย ${unpaidLogs.length} รายการ • ยอดเบิกล่วงหน้าค้าง ${formatBaht(worker.currentAdvanceBalance)} บาท`}
    >
      <form onSubmit={handleSettle} className="space-y-4">
        <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-3 text-xs">
          {unpaidLogs.map((l) => (
            <div key={l.id} className="flex justify-between gap-2">
              <span>{l.workDescription}</span>
              <span className="font-bold">{formatBaht(l.grossWage)} บ.</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ThaiDateInput
            label="วันที่จ่ายปิดยอด"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
          <div>
            <label className="mb-1 block text-sm font-semibold">หักเงินเบิกล่วงหน้า (บ.)</label>
            <input
              type="number"
              min={0}
              max={Math.min(totalGross, worker.currentAdvanceBalance)}
              value={deductAdvanceInput}
              onChange={(e) => setDeductAdvanceInput(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ช่องทางจ่าย</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "cash" | "transfer")}
              className="input-sunlit"
            >
              <option value="cash">เงินสด</option>
              <option value="transfer">โอนเงิน</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl bg-[var(--accent-soft)] p-4 text-sm">
          <div className="flex justify-between">
            <span>ค่าแรงรวม:</span>
            <strong>{formatBaht(settlement.grossWage)} บาท</strong>
          </div>
          <div className="flex justify-between text-[var(--semantic-warning)]">
            <span>หักเบิกล่วงหน้า:</span>
            <strong>-{formatBaht(settlement.advanceDeducted)} บาท</strong>
          </div>
          <div className="flex justify-between border-t border-[var(--border-hairline)] pt-1.5 text-base font-semibold text-[var(--accent)]">
            <span>จ่ายเงินสุทธิ:</span>
            <span>{formatBaht(settlement.netPaid)} บาท</span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            ยืนยันจ่าย &amp; ออกสลิป LINE
          </button>
        </div>
      </form>
    </Modal>
  );
}
