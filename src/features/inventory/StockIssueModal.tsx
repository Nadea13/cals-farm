"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { InventoryItem, InventoryMovement, Transaction } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateStockIssue } from "@/domain/inventoryCosting";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface StockIssueModalProps {
  open: boolean;
  onClose: () => void;
  item: InventoryItem | null;
}

export function StockIssueModal({ open, onClose, item }: StockIssueModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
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

  const [date, setDate] = useState(getTodayIso());
  const [issueQty, setIssueQty] = useState("50");
  const [plotId, setPlotId] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setDate(getTodayIso());
    setIssueQty(item ? String(Math.min(item.currentQty || 50, item.packSizeInBaseUnit || 50)) : "50");
    const firstPlot = (plots ?? [])[0];
    setPlotId(firstPlot?.id ?? "");
    const firstCyc = (cycles ?? []).find((c) => c.plotId === firstPlot?.id);
    setCycleId(firstCyc?.id ?? "");
    setNotes("");
  }, [open, item, plots, cycles]);

  if (!item) return null;

  const qtyNum = Math.max(0, Number(issueQty) || 0);
  const calc = calculateStockIssue(item.currentQty, item.avgUnitCost, qtyNum);
  const availableCycles = (cycles ?? []).filter((c) => c.plotId === plotId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0 || !plotId) return;

    await db.transaction("rw", [db.inventoryItems, db.inventoryMovements, db.transactions], async () => {
      if (calc.hasShortage) {
        // Auto-log adjustment so audit trail remains clean if farmer confirms shortage override
        const adj: InventoryMovement = {
          ...createMeta(),
          itemId: item.id,
          type: "adjustment",
          date,
          qtyDelta: calc.shortageQty,
          unitCost: item.avgUnitCost,
          totalCost: Math.round(calc.shortageQty * item.avgUnitCost * 100) / 100,
          notes: "ปรับยอดคลังอัตโนมัติ (เบิกใช้เกินยอดบันทึกเดิม)",
        };
        await db.inventoryMovements.put(adj);
      }

      await db.inventoryItems.put(
        touchMeta({
          ...item,
          currentQty: calc.remainingQtyAfter,
        })
      );

      const movId = createMeta().id;
      const txId = createMeta().id;
      const flags = resolveLedgerFlags("plot_direct", "stock_issue");

      const tx: Transaction = {
        ...createMeta(txId),
        date,
        type: "expense",
        ledgerScope: "plot_direct",
        category:
          item.category === "chemical"
            ? "pesticide_herbicide"
            : item.category === "seed"
            ? "seed_seedling"
            : item.category === "fuel_oil"
            ? "fuel_energy"
            : "fertilizer",
        title: `เบิกคลัง: ${item.name} (${qtyNum} ${item.baseUnit})`,
        amount: calc.issueCost,
        plotId,
        cycleId: cycleId || null,
        paymentMethod: "stock_issue",
        affectsCashflow: flags.affectsCashflow, // false!
        affectsPlotCost: flags.affectsPlotCost, // true!
        inventoryMovementId: movId,
        attachmentIds: [],
        notes: notes.trim() || undefined,
      };
      await db.transactions.put(tx);

      const mov: InventoryMovement = {
        ...createMeta(movId),
        itemId: item.id,
        type: "usage",
        date,
        qtyDelta: -qtyNum,
        unitCost: item.avgUnitCost,
        totalCost: calc.issueCost,
        plotId,
        cycleId: cycleId || null,
        transactionId: tx.id,
        notes: notes.trim() || undefined,
      };
      await db.inventoryMovements.put(mov);
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`เบิกใช้: ${item.name}`}
      subtitle={`คงเหลือ ${item.currentQty.toLocaleString("th-TH")} ${item.baseUnit} • ต้นทุนเฉลี่ย ${formatBaht(item.avgUnitCost, true)} บ./${item.baseUnit}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">จำนวนที่เบิกใช้ ({item.baseUnit}) *</label>
            <input
              type="number"
              required
              min={0.01}
              step="0.01"
              value={issueQty}
              onChange={(e) => setIssueQty(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <ThaiDateInput
            label="วันที่นำไปใช้"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ใช้ในแปลงไหน *</label>
            <select
              required
              value={plotId}
              onChange={(e) => {
                setPlotId(e.target.value);
                const firstC = (cycles ?? []).find((c) => c.plotId === e.target.value);
                setCycleId(firstC?.id ?? "");
              }}
              className="input-sunlit"
            >
              {(plots ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">รอบปลูก</label>
            <select
              value={cycleId}
              onChange={(e) => setCycleId(e.target.value)}
              className="input-sunlit"
            >
              <option value="">ไม่ระบุรอบ (ลงระดับแปลง)</option>
              {availableCycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {calc.hasShortage && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--semantic-negative-soft)] p-3 text-xs font-semibold text-[var(--semantic-negative)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              ยอดเบิกเกินคงเหลือในคลัง (ขาดอยู่ {calc.shortageQty} {item.baseUnit}) — หากยืนยัน ระบบจะบันทึกปรับยอดสต็อกเป็น 0 ให้อัตโนมัติ
            </span>
          </div>
        )}

        <div className="rounded-xl bg-[var(--bg-raised)] p-3 text-sm">
          <div className="flex justify-between">
            <span>มูลค่าต้นทุนที่ลงแปลง:</span>
            <strong className="text-[var(--accent)]">{formatBaht(calc.issueCost, true)} บาท</strong>
          </div>
          <div className="mt-1 flex justify-between text-xs text-[var(--text-secondary)]">
            <span>คงเหลือในคลังหลังเบิก:</span>
            <span>
              {calc.remainingQtyAfter.toLocaleString("th-TH")} {item.baseUnit}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            {calc.hasShortage ? "ยืนยันปรับยอดและเบิกใช้" : "ยืนยันเบิกใช้ลงแปลง"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
