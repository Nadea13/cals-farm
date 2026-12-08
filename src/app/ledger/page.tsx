"use client";

import { BookOpen, Building2, Landmark, Plus, Wallet } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FilterPillTabs } from "@/components/ui/FilterPillTabs";
import { PrecisionSelect } from "@/components/ui/PrecisionSelect";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Transaction } from "@/db/types";
import { formatBaht } from "@/domain/money";
import { DebtList } from "@/features/debts/DebtList";
import { TransactionFormModal } from "@/features/ledger/TransactionFormModal";
import { TransactionList } from "@/features/ledger/TransactionList";

type LedgerTab = "plot_cost" | "cashflow" | "overhead" | "debts";

const LEDGER_TABS = [
  { id: "plot_cost" as const, label: "ต้นทุน & รายได้แปลง", icon: BookOpen },
  { id: "cashflow" as const, label: "กระแสเงินสดเข้า-ออก", icon: Wallet },
  { id: "overhead" as const, label: "ค่าใช้จ่ายส่วนกลาง", icon: Building2 },
  { id: "debts" as const, label: "เงินเชื่อร้านเกษตร & ธ.ก.ส.", icon: Landmark },
];

function LedgerContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as LedgerTab | null) ?? "plot_cost";

  const [tab, setTab] = useState<LedgerTab>(initialTab);
  const [filterPlotId, setFilterPlotId] = useState("");
  const [filterType, setFilterType] = useState<"" | "expense" | "income">("");
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  useEffect(() => {
    const qTab = searchParams.get("tab") as LedgerTab | null;
    if (qTab) setTab(qTab);
  }, [searchParams]);

  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const sortedTx = [...(transactions ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const filteredTx = sortedTx.filter((tx) => {
    if (tab === "plot_cost" && !tx.affectsPlotCost) return false;
    if (tab === "cashflow" && !tx.affectsCashflow) return false;
    if (tab === "overhead" && tx.ledgerScope !== "farm_overhead") return false;
    if (filterPlotId && tx.plotId !== filterPlotId) return false;
    if (filterType && tx.type !== filterType) return false;
    return true;
  });

  const sumExpense = filteredTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const sumIncome = filteredTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            สมุดบัญชีฟาร์ม &amp; เงินเชื่อ
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            แยกมุมมองต้นทุนแปลงจริงกับกระแสเงินสดเข้า-ออกชัดเจน
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setTxModalOpen(true);
          }}
          className="btn-field btn-primary"
        >
          <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>จดรายรับ-รายจ่าย</span>
        </button>
      </div>

      <FilterPillTabs
        ariaLabel="มุมมองบัญชี"
        items={LEDGER_TABS}
        value={tab}
        onChange={setTab}
      />

      {tab === "debts" ? (
        <DebtList />
      ) : (
        <>
          <div className="surface-card flex flex-col justify-between gap-4 p-4 sm:p-6 lg:flex-row lg:items-center">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[440px]">
              <PrecisionSelect
                label="แปลง / ขอบเขต"
                value={filterPlotId}
                onChange={setFilterPlotId}
                options={[
                  { value: "", label: "ทุกแปลง / รวมส่วนกลาง" },
                  ...(plots ?? []).map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
              <PrecisionSelect
                label="ประเภท"
                value={filterType}
                onChange={(val) => setFilterType(val as "" | "expense" | "income")}
                options={[
                  { value: "", label: "ทั้งรับและจ่าย" },
                  { value: "expense", label: "เฉพาะรายจ่าย" },
                  { value: "income", label: "เฉพาะรายรับ" },
                ]}
              />
            </div>

            <div className="flex flex-wrap gap-6">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">รายจ่ายตามตัวกรอง</div>
                <div className="font-display-num mt-1 text-xl font-semibold text-[var(--semantic-negative)]">
                  {formatBaht(sumExpense)} บ.
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-secondary)]">รายรับตามตัวกรอง</div>
                <div className="font-display-num mt-1 text-xl font-semibold text-[var(--semantic-positive)]">
                  {formatBaht(sumIncome)} บ.
                </div>
              </div>
            </div>
          </div>

          <TransactionList
            transactions={filteredTx}
            plots={plots ?? []}
            cycles={cycles ?? []}
            calendarMode={profile?.calendarMode ?? "BE"}
            hasActiveFilter={Boolean(filterPlotId || filterType)}
            onAdd={() => {
              setEditingTx(null);
              setTxModalOpen(true);
            }}
            onEdit={(tx) => {
              setEditingTx(tx);
              setTxModalOpen(true);
            }}
          />
        </>
      )}

      <TransactionFormModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        editingTx={editingTx}
      />
    </div>
  );
}

export default function LedgerPage() {
  return (
    <Suspense fallback={<div className="surface-card p-6 text-center text-sm text-[var(--text-secondary)]">กำลังโหลดสมุดบัญชี...</div>}>
      <LedgerContent />
    </Suspense>
  );
}
