"use client";

import { useEffect, useState } from "react";
import { createMeta, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Activity, InventoryItem, InventoryMovement, Transaction } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateStockIssue } from "@/domain/inventoryCosting";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface CompleteActivityModalProps {
  open: boolean;
  onClose: () => void;
  activity: Activity | null;
  inventoryItems: InventoryItem[];
}

export function CompleteActivityModal({
  open,
  onClose,
  activity,
  inventoryItems,
}: CompleteActivityModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [completedDate, setCompletedDate] = useState(getTodayIso());
  const [issueStock, setIssueStock] = useState(true);
  const [qtyUsed, setQtyUsed] = useState("0");
  const [cashCost, setCashCost] = useState("0");

  const linkedItem = inventoryItems.find((i) => i.id === activity?.linkedInventoryItemId);

  useEffect(() => {
    if (!open || !activity) return;
    setCompletedDate(getTodayIso());
    setIssueStock(Boolean(activity.linkedInventoryItemId));
    setQtyUsed(String(activity.linkedQtyUsed ?? 0));
    setCashCost(String(activity.estimatedCost ?? 0));
  }, [open, activity]);

  if (!activity) return null;

  const qtyNum = Math.max(0, Number(qtyUsed) || 0);
  const cashNum = Math.max(0, Number(cashCost) || 0);
  const stockCalc = linkedItem ? calculateStockIssue(linkedItem.currentQty, linkedItem.avgUnitCost, qtyNum) : null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();

    await db.transaction(
      "rw",
      [db.activities, db.inventoryItems, db.inventoryMovements, db.transactions],
      async () => {
        let txId: string | null = null;

        if (issueStock && linkedItem && stockCalc && qtyNum > 0) {
          await db.inventoryItems.put(
            touchMeta({ ...linkedItem, currentQty: stockCalc.remainingQtyAfter })
          );
          const movId = createMeta().id;
          const flags = resolveLedgerFlags("plot_direct", "stock_issue");
          const stockTx: Transaction = {
            ...createMeta(),
            date: completedDate,
            type: "expense",
            ledgerScope: "plot_direct",
            category: linkedItem.category === "chemical" ? "pesticide_herbicide" : "fertilizer",
            title: `${activity.title} (เบิก ${linkedItem.name} ${qtyNum} ${linkedItem.baseUnit})`,
            amount: stockCalc.issueCost,
            plotId: activity.plotId,
            cycleId: activity.cycleId,
            paymentMethod: "stock_issue",
            affectsCashflow: flags.affectsCashflow,
            affectsPlotCost: flags.affectsPlotCost,
            inventoryMovementId: movId,
            attachmentIds: [],
          };
          await db.transactions.put(stockTx);
          txId = stockTx.id;

          const mov: InventoryMovement = {
            ...createMeta(movId),
            itemId: linkedItem.id,
            type: "usage",
            date: completedDate,
            qtyDelta: -qtyNum,
            unitCost: linkedItem.avgUnitCost,
            totalCost: stockCalc.issueCost,
            plotId: activity.plotId,
            cycleId: activity.cycleId,
            transactionId: stockTx.id,
            activityId: activity.id,
          };
          await db.inventoryMovements.put(mov);
        }

        if (cashNum > 0) {
          const flags = resolveLedgerFlags("plot_direct", "cash");
          const cashTx: Transaction = {
            ...createMeta(),
            date: completedDate,
            type: "expense",
            ledgerScope: "plot_direct",
            category: activity.activityType === "harvesting" ? "contractor_service" : "labor_wage",
            title: activity.title,
            amount: cashNum,
            plotId: activity.plotId,
            cycleId: activity.cycleId,
            paymentMethod: "cash",
            affectsCashflow: flags.affectsCashflow,
            affectsPlotCost: flags.affectsPlotCost,
            attachmentIds: [],
          };
          await db.transactions.put(cashTx);
          if (!txId) txId = cashTx.id;
        }

        await db.activities.put(
          touchMeta({
            ...activity,
            status: "done",
            completedDate,
            actualTransactionId: txId,
          })
        );
      }
    );

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ทำกิจกรรมเสร็จแล้ว (1-Step)"
      subtitle={activity.title}
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <ThaiDateInput
          label="วันที่ทำจริง"
          value={completedDate}
          onChange={setCompletedDate}
          calendarMode={profile?.calendarMode ?? "BE"}
        />

        {linkedItem && (
          <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)] p-3.5 text-sm">
            <label className="flex items-center gap-2 font-bold text-[var(--accent)]">
              <input
                type="checkbox"
                checked={issueStock}
                onChange={(e) => setIssueStock(e.target.checked)}
                className="h-5 w-5 accent-[var(--accent)]"
              />
              <span>ตัดสต็อกอัตโนมัติ: {linkedItem.name}</span>
            </label>
            {issueStock && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="mb-1 block text-xs font-semibold">ปริมาณที่ใช้ ({linkedItem.baseUnit})</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={qtyUsed}
                    onChange={(e) => setQtyUsed(e.target.value)}
                    className="input-sunlit"
                  />
                </div>
                <div className="flex flex-col justify-end pb-2 text-xs font-bold text-[var(--accent)]">
                  มูลค่าต้นทุน: {formatBaht(stockCalc?.issueCost ?? 0, true)} บ.
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-semibold">ค่าจ้าง/ค่าใช้จ่ายเงินสดเพิ่มเติม (บาท, ใส่ 0 ถ้าไม่มี)</label>
          <input
            type="number"
            min={0}
            value={cashCost}
            onChange={(e) => setCashCost(e.target.value)}
            className="input-sunlit font-bold"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            ยืนยันเสร็จสิ้น &amp; ลงบัญชี
          </button>
        </div>
      </form>
    </Modal>
  );
}
