"use client";

import { Edit3, Paperclip, Plus, Trash2 } from "lucide-react";
import { softDeleteMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { Cycle, Plot, Transaction } from "@/db/types";
import { COST_CATEGORY_LABELS } from "@/domain/costing";
import { formatBaht } from "@/domain/money";
import { formatThaiDate } from "@/domain/thaiDate";

const PAYMENT_LABEL: Record<Transaction["paymentMethod"], string> = {
  cash: "เงินสด",
  transfer: "โอนเงิน",
  credit_shop: "เงินเชื่อร้าน",
  baac_credit: "วงเงิน ธ.ก.ส.",
  stock_issue: "เบิกจากคลัง",
};

interface TransactionListProps {
  transactions: Transaction[];
  plots: Plot[];
  cycles: Cycle[];
  calendarMode: "BE" | "CE";
  hasActiveFilter?: boolean;
  onAdd?: () => void;
  onEdit: (tx: Transaction) => void;
}

export function TransactionList({
  transactions,
  plots,
  cycles,
  calendarMode,
  hasActiveFilter,
  onAdd,
  onEdit,
}: TransactionListProps) {
  const plotMap = new Map(plots.map((p) => [p.id, p.name]));
  const cycleMap = new Map(cycles.map((c) => [c.id, c.name]));

  if (transactions.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
        <p className="text-base font-medium text-[var(--text-secondary)]">
          {hasActiveFilter ? "ไม่พบรายการบัญชีตามตัวกรองที่เลือก" : "ยังไม่มีรายการบัญชีในฟาร์ม"}
        </p>
        {onAdd && (
          <button type="button" onClick={onAdd} className="btn-field btn-primary">
            <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>จดรายรับ-รายจ่ายรายการแรก</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="surface-card divide-y divide-[var(--border-hairline)] overflow-hidden">
      {transactions.map((tx) => {
        const isIncome = tx.type === "income";
        const plotName = tx.plotId ? plotMap.get(tx.plotId) : null;
        const cycleName = tx.cycleId ? cycleMap.get(tx.cycleId) : null;

        return (
          <div
            key={tx.id}
            className="flex flex-col justify-between gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-6"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-medium text-[var(--text-primary)] sm:text-base">
                  {tx.title}
                </span>
                {tx.affectsPlotCost && (
                  <span
                    className={`ui-tag ${
                      tx.ledgerScope === "farm_overhead"
                        ? "bg-[var(--bg-raised)] text-[var(--text-secondary)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent)]"
                    }`}
                  >
                    {tx.ledgerScope === "farm_overhead" ? "ส่วนกลาง" : "ต้นทุนแปลง"}
                  </span>
                )}
                {tx.attachmentIds && tx.attachmentIds.length > 0 && (
                  <span className="ui-tag bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]">
                    <Paperclip aria-hidden="true" strokeWidth={1.5} className="h-3 w-3" />
                    <span className="font-mono-num">{tx.attachmentIds.length}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="font-mono-num">{formatThaiDate(tx.date, calendarMode)}</span>
                <span aria-hidden="true">·</span>
                <span>{COST_CATEGORY_LABELS[tx.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{PAYMENT_LABEL[tx.paymentMethod]}</span>
                {tx.affectsCashflow && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>กระแสเงินสด</span>
                  </>
                )}
                {(plotName || cycleName) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {plotName ?? ""}
                      {cycleName ? ` / ${cycleName}` : ""}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div
                className={`font-mono-num whitespace-nowrap text-base font-semibold ${
                  isIncome ? "text-[var(--semantic-positive)]" : "text-[var(--semantic-negative)]"
                }`}
              >
                {isIncome ? "+" : "-"}
                {formatBaht(tx.amount)} บ.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  className="btn-field btn-secondary !min-h-0 h-9 w-9 !rounded-full !p-0"
                  aria-label="แก้ไขรายการ"
                >
                  <Edit3 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => db.transactions.put(softDeleteMeta(tx))}
                  className="btn-field btn-danger !min-h-0 h-9 w-9 !rounded-full !p-0"
                  aria-label="ลบรายการ"
                >
                  <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
