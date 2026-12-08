"use client";

import { CheckCircle2, CreditCard, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, softDeleteMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Debt } from "@/db/types";
import { estimateAccruedInterest, isDebtDueSoon } from "@/domain/debtMath";
import { formatBaht } from "@/domain/money";
import { formatThaiDate, getTodayIso } from "@/domain/thaiDate";
import { DebtFormModal } from "./DebtFormModal";
import { DebtRepaymentModal } from "./DebtRepaymentModal";

const DEBT_TYPE_LABEL: Record<Debt["debtType"], string> = {
  ag_shop_credit: "เงินเชื่อร้านเกษตร",
  baac_loan: "สินเชื่อ ธ.ก.ส.",
  cooperative: "สหกรณ์",
  personal_credit: "เงินทุนอื่น",
};

export function DebtList() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const debts = useSafeLiveQuery(async () => (await db.debts.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);

  const [addOpen, setAddOpen] = useState(false);
  const [repayDebt, setRepayDebt] = useState<Debt | null>(null);

  const cycleMap = new Map((cycles ?? []).map((c) => [c.id, c.name]));
  const todayIso = getTodayIso();
  const calMode = profile?.calendarMode ?? "BE";

  const totalRemaining = (debts ?? [])
    .filter((d) => d.status !== "paid")
    .reduce((s, d) => s + d.remainingPrincipal, 0);

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            ยอดหนี้สิน &amp; เงินเชื่อคงค้างรวม
          </div>
          <div className="font-display-num mt-1 text-2xl font-semibold text-[var(--semantic-warning)]">
            {formatBaht(totalRemaining)} บาท
          </div>
        </div>
        <button type="button" onClick={() => setAddOpen(true)} className="btn-field btn-primary">
          <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>เพิ่มรายการเงินเชื่อ / ธ.ก.ส.</span>
        </button>
      </div>

      {(debts ?? []).length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <p className="text-base font-medium text-[var(--text-secondary)]">
            ยังไม่มีรายการหนี้สินหรือเงินเชื่อร้านเกษตร
          </p>
          <button type="button" onClick={() => setAddOpen(true)} className="btn-field btn-primary">
            <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>เพิ่มรายการเงินเชื่อ / ธ.ก.ส.</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {(debts ?? []).map((debt) => {
            const estInterest =
              debt.status === "paid"
                ? 0
                : estimateAccruedInterest(
                    debt.remainingPrincipal,
                    debt.annualInterestRate,
                    debt.startDate,
                    todayIso
                  );
            const dueSoon = isDebtDueSoon(debt, todayIso, 21);

            return (
              <div key={debt.id} className="surface-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ui-tag bg-[var(--bg-raised)] text-[var(--text-primary)]">
                        {DEBT_TYPE_LABEL[debt.debtType]}
                      </span>
                      {debt.status === "paid" ? (
                        <span className="ui-tag bg-[var(--accent-soft)] text-[var(--accent)]">
                          <CheckCircle2 aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                          ชำระครบแล้ว
                        </span>
                      ) : dueSoon ? (
                        <span className="ui-tag bg-[var(--semantic-negative-soft)] text-[var(--semantic-negative)]">
                          ใกล้ครบกำหนดชำระ
                        </span>
                      ) : null}
                      {debt.dueAfterCycleId && (
                        <span className="ui-tag bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]">
                          จ่ายหลังเกี่ยว: {cycleMap.get(debt.dueAfterCycleId) ?? "รอบปลูก"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {debt.creditorName}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)]">{debt.title}</p>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      เริ่ม {formatThaiDate(debt.startDate, calMode)}
                      {debt.dueDate ? ` · กำหนดชำระ ${formatThaiDate(debt.dueDate, calMode)}` : ""}
                      {debt.annualInterestRate > 0
                        ? ` · ดอกเบี้ย ${debt.annualInterestRate}%/ปี`
                        : " · ไม่มีดอกเบี้ย"}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-3">
                    <div className="text-right">
                      <div className="text-xs text-[var(--text-secondary)]">คงเหลือเงินต้น</div>
                      <div className="font-display-num mt-0.5 text-xl font-semibold text-[var(--semantic-negative)]">
                        {formatBaht(debt.remainingPrincipal)} บ.
                      </div>
                      {estInterest > 0 && (
                        <div className="font-mono-num mt-0.5 text-xs text-[var(--semantic-warning)]">
                          ดอกเบี้ยสะสม ~{formatBaht(estInterest)} บ.
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {debt.status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => setRepayDebt(debt)}
                          className="btn-field btn-primary !min-h-0 h-9 px-3 text-xs"
                        >
                          <CreditCard aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                          <span>ชำระหนี้</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => db.debts.put(softDeleteMeta(debt))}
                        className="btn-field btn-danger !min-h-0 h-9 w-9 !rounded-full !p-0"
                        aria-label="ลบรายการหนี้"
                      >
                        <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DebtFormModal open={addOpen} onClose={() => setAddOpen(false)} />
      <DebtRepaymentModal open={Boolean(repayDebt)} onClose={() => setRepayDebt(null)} debt={repayDebt} />
    </div>
  );
}
