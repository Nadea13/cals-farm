"use client";

import { Banknote, CheckCircle2, ClipboardList, UserPlus } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Worker } from "@/db/types";
import { formatBaht } from "@/domain/money";
import { formatThaiDate } from "@/domain/thaiDate";
import { LineSummaryCardModal, type LineCardData } from "@/components/share/LineSummaryCardModal";
import { LaborLogModal } from "@/features/labor/LaborLogModal";
import { SettlementModal } from "@/features/labor/SettlementModal";
import { WorkerModal } from "@/features/labor/WorkerModal";

export default function LaborPage() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const workers = useSafeLiveQuery(async () => (await db.workers.toArray()).filter(isNotDeleted), [], []);
  const laborLogs = useSafeLiveQuery(
    async () => (await db.laborLogs.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logMode, setLogMode] = useState<"work" | "advance">("work");
  const [preselectedWorkerId, setPreselectedWorkerId] = useState<string | undefined>(undefined);
  const [settleWorker, setSettleWorker] = useState<Worker | null>(null);
  const [slipCard, setSlipCard] = useState<LineCardData | null>(null);

  const calMode = profile?.calendarMode ?? "BE";
  const workerMap = new Map((workers ?? []).map((w) => [w.id, w]));

  const totalUnpaid = (laborLogs ?? [])
    .filter((l) => l.paymentStatus === "unpaid")
    .reduce((s, l) => s + l.grossWage, 0);
  const totalAdvances = (workers ?? []).reduce((s, w) => s + w.currentAdvanceBalance, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            คนงาน ค่าแรง &amp; เบิกล่วงหน้า
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ค้างจ่ายค่าแรง{" "}
            <strong className="font-mono-num font-semibold text-[var(--semantic-negative)]">
              {formatBaht(totalUnpaid)} บ.
            </strong>{" "}
            · ยอดเบิกล่วงหน้าค้างหัก{" "}
            <strong className="font-mono-num font-semibold text-[var(--semantic-warning)]">
              {formatBaht(totalAdvances)} บ.
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setWorkerModalOpen(true)} className="btn-field btn-secondary">
            <UserPlus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>เพิ่มคนงาน</span>
          </button>
          <button
            type="button"
            disabled={(workers ?? []).length === 0}
            onClick={() => {
              setPreselectedWorkerId(undefined);
              setLogMode("work");
              setLogModalOpen(true);
            }}
            className="btn-field btn-primary disabled:opacity-50"
          >
            <ClipboardList aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>จดค่าแรง / เบิกล่วงหน้า</span>
          </button>
        </div>
      </div>

      {(workers ?? []).length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <p className="text-base font-medium text-[var(--text-secondary)]">
            ยังไม่มีรายชื่อคนงานในฟาร์ม
          </p>
          <button
            type="button"
            onClick={() => setWorkerModalOpen(true)}
            className="btn-field btn-primary"
          >
            <UserPlus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>เพิ่มคนงานคนแรกของคุณ</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          {(workers ?? []).map((w) => {
            const unpaid = (laborLogs ?? []).filter(
              (l) => l.workerId === w.id && l.paymentStatus === "unpaid"
            );
            const unpaidSum = unpaid.reduce((s, l) => s + l.grossWage, 0);

            return (
              <div key={w.id} className="surface-card space-y-4 p-4 sm:p-6">
                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {w.name} {w.nickname ? `(${w.nickname})` : ""}
                  </h3>
                  <p className="font-mono-num mt-1 text-xs text-[var(--text-secondary)]">
                    อัตราปกติ {formatBaht(w.defaultRate)} บ. (
                    {w.defaultWageType === "daily"
                      ? "รายวัน"
                      : w.defaultWageType === "contract_rai"
                      ? "ต่อไร่"
                      : "ต่อชิ้น"}
                    ){w.phone ? ` · ${w.phone}` : ""}
                  </p>
                </div>

                <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 py-3.5">
                  <div className="px-3 sm:px-4">
                    <div className="text-xs text-[var(--text-secondary)]">
                      ค่าแรงรอจ่าย ({unpaid.length} งาน)
                    </div>
                    <div className="font-mono-num mt-1 text-base font-semibold text-[var(--accent)]">
                      {formatBaht(unpaidSum)} บ.
                    </div>
                  </div>
                  <div className="px-3 sm:px-4">
                    <div className="text-xs text-[var(--text-secondary)]">เบิกล่วงหน้าคงค้าง</div>
                    <div className="font-mono-num mt-1 text-base font-semibold text-[var(--semantic-warning)]">
                      {formatBaht(w.currentAdvanceBalance)} บ.
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreselectedWorkerId(w.id);
                      setLogMode("work");
                      setLogModalOpen(true);
                    }}
                    className="btn-field btn-secondary flex-1 text-xs"
                  >
                    + จดวันทำงาน
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreselectedWorkerId(w.id);
                      setLogMode("advance");
                      setLogModalOpen(true);
                    }}
                    className="btn-field flex-1 border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] text-xs text-[var(--semantic-warning)]"
                  >
                    เบิกล่วงหน้า
                  </button>
                  {unpaid.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSettleWorker(w)}
                      className="btn-field btn-primary w-full"
                    >
                      <Banknote aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                      <span>จ่ายปิดยอด &amp; หักเงินเบิก</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="surface-card overflow-hidden">
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">ประวัติค่าแรงและการเบิกเงิน</h2>
        </div>
        {(laborLogs ?? []).length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)] sm:p-8">
            ยังไม่มีประวัติค่าแรงหรือการเบิกเงินล่วงหน้า
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {[...(laborLogs ?? [])]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 25)
              .map((log) => {
                const w = workerMap.get(log.workerId);
                return (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-6 sm:py-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                          {formatThaiDate(log.date, calMode)}
                        </span>
                        {log.logType === "advance" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--semantic-warning-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--semantic-warning)]">
                            เบิกล่วงหน้า
                          </span>
                        ) : log.paymentStatus === "paid" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                            <CheckCircle2 aria-hidden="true" strokeWidth={1.5} className="h-3 w-3" />
                            <span>จ่ายแล้ว</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--semantic-negative-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--semantic-negative)]">
                            รอจ่ายปิดยอด
                          </span>
                        )}
                      </div>
                      <div className="font-medium text-[var(--text-primary)]">
                        {w?.nickname || w?.name || "คนงาน"} — {log.workDescription}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num font-semibold text-[var(--text-primary)]">
                        {log.logType === "advance"
                          ? `${formatBaht(log.netPaid)} บ.`
                          : `${formatBaht(log.grossWage)} บ.`}
                      </div>
                      {log.advanceDeducted > 0 && (
                        <div className="font-mono-num text-xs text-[var(--semantic-warning)]">
                          หักล่วงหน้า {formatBaht(log.advanceDeducted)} · จ่ายจริง {formatBaht(log.netPaid)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <WorkerModal open={workerModalOpen} onClose={() => setWorkerModalOpen(false)} />
      <LaborLogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        workers={workers ?? []}
        initialMode={logMode}
        preselectedWorkerId={preselectedWorkerId}
      />
      <SettlementModal
        open={Boolean(settleWorker)}
        onClose={() => setSettleWorker(null)}
        worker={settleWorker}
        unpaidLogs={(laborLogs ?? []).filter(
          (l) => l.workerId === settleWorker?.id && l.paymentStatus === "unpaid"
        )}
        onSettledShowSlip={setSlipCard}
      />
      <LineSummaryCardModal open={Boolean(slipCard)} onClose={() => setSlipCard(null)} data={slipCard} />
    </div>
  );
}
