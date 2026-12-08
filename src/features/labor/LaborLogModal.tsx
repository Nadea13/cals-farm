"use client";

import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { LaborLog, LaborLogType, Transaction, Worker } from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateGrossWage } from "@/domain/laborMath";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface LaborLogModalProps {
  open: boolean;
  onClose: () => void;
  workers: Worker[];
  initialMode?: "work" | "advance";
  preselectedWorkerId?: string;
}

export function LaborLogModal({
  open,
  onClose,
  workers,
  initialMode = "work",
  preselectedWorkerId,
}: LaborLogModalProps) {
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

  const [mode, setMode] = useState<"work" | "advance">(initialMode);
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(getTodayIso());
  const [logType, setLogType] = useState<LaborLogType>("daily");
  const [plotId, setPlotId] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rate, setRate] = useState("400");
  const [payImmediately, setPayImmediately] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setDate(getTodayIso());
    const targetWorker = workers.find((w) => w.id === preselectedWorkerId) ?? workers[0];
    setWorkerId(targetWorker?.id ?? "");
    setLogType(targetWorker?.defaultWageType ?? "daily");
    setRate(initialMode === "advance" ? "500" : String(targetWorker?.defaultRate ?? 400));
    setQuantity("1");
    const fp = (plots ?? [])[0];
    setPlotId(fp?.id ?? "");
    const fc = (cycles ?? []).find((c) => c.plotId === fp?.id);
    setCycleId(fc?.id ?? "");
    setWorkDescription(initialMode === "advance" ? "เบิกค่าแรงล่วงหน้า" : "");
    setPayImmediately(false);
  }, [open, initialMode, preselectedWorkerId, workers, plots, cycles]);

  const gross = calculateGrossWage(Number(quantity) || 0, Number(rate) || 0);
  const selectedWorker = workers.find((w) => w.id === workerId);
  const availableCycles = (cycles ?? []).filter((c) => c.plotId === plotId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorker) return;

    if (mode === "advance") {
      const advAmount = Math.max(0, Number(rate) || 0);
      if (advAmount <= 0) return;

      await db.transaction("rw", [db.workers, db.laborLogs, db.transactions], async () => {
        const logId = createMeta().id;
        const flags = resolveLedgerFlags("labor_advance", "cash");
        const tx: Transaction = {
          ...createMeta(),
          date,
          type: "expense",
          ledgerScope: "labor_advance",
          category: "labor_wage",
          title: `${selectedWorker.nickname || selectedWorker.name} เบิกค่าแรงล่วงหน้า`,
          amount: advAmount,
          plotId: null,
          cycleId: null,
          paymentMethod: "cash",
          affectsCashflow: flags.affectsCashflow, // true
          affectsPlotCost: flags.affectsPlotCost, // false until settled!
          laborLogId: logId,
          attachmentIds: [],
        };
        await db.transactions.put(tx);

        const log: LaborLog = {
          ...createMeta(logId),
          workerId: selectedWorker.id,
          date,
          logType: "advance",
          workDescription: workDescription.trim() || "เบิกเงินล่วงหน้า",
          quantity: 1,
          rate: advAmount,
          grossWage: 0,
          advanceDeducted: 0,
          netPaid: advAmount,
          paymentStatus: "paid",
          transactionId: tx.id,
        };
        await db.laborLogs.put(log);

        await db.workers.put(
          touchMeta({
            ...selectedWorker,
            currentAdvanceBalance: Math.round((selectedWorker.currentAdvanceBalance + advAmount) * 100) / 100,
          })
        );
      });
      onClose();
      return;
    }

    if (gross <= 0 || !workDescription.trim()) return;

    await db.transaction("rw", [db.laborLogs, db.transactions], async () => {
      const logId = createMeta().id;
      let txId: string | null = null;

      if (payImmediately) {
        const flags = resolveLedgerFlags(plotId ? "plot_direct" : "farm_overhead", "cash");
        const tx: Transaction = {
          ...createMeta(),
          date,
          type: "expense",
          ledgerScope: plotId ? "plot_direct" : "farm_overhead",
          category: "labor_wage",
          title: `ค่าแรง ${selectedWorker.nickname || selectedWorker.name}: ${workDescription.trim()}`,
          amount: gross,
          plotId: plotId || null,
          cycleId: plotId ? cycleId || null : null,
          paymentMethod: "cash",
          affectsCashflow: flags.affectsCashflow,
          affectsPlotCost: flags.affectsPlotCost,
          laborLogId: logId,
          attachmentIds: [],
        };
        await db.transactions.put(tx);
        txId = tx.id;
      }

      const log: LaborLog = {
        ...createMeta(logId),
        workerId: selectedWorker.id,
        date,
        logType,
        plotId: plotId || null,
        cycleId: plotId ? cycleId || null : null,
        workDescription: workDescription.trim(),
        quantity: Number(quantity) || 1,
        rate: Number(rate) || 0,
        grossWage: gross,
        advanceDeducted: 0,
        netPaid: payImmediately ? gross : 0,
        paymentStatus: payImmediately ? "paid" : "unpaid",
        transactionId: txId,
      };
      await db.laborLogs.put(log);
    });

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "advance" ? "บันทึกคนงานเบิกล่วงหน้า" : "บันทึกวันทำงาน / ค่าจ้างเหมา"}
      subtitle={
        mode === "advance"
          ? "ยอดเบิกล่วงหน้าจะถูกหักคืนอัตโนมัติในหน้าจ่ายปิดยอดค่าแรง"
          : "บันทึกไว้รอจ่ายปิดยอดรวม หรือติ๊กจ่ายเงินสดทันที"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("work")}
            className={`btn-field border text-sm ${
              mode === "work" ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            บันทึกทำงาน (รอ/จ่ายค่าแรง)
          </button>
          <button
            type="button"
            onClick={() => setMode("advance")}
            className={`btn-field border text-sm ${
              mode === "advance" ? "border-[var(--semantic-warning)] bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]" : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            เบิกเงินล่วงหน้า
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">เลือกคนงาน *</label>
            <select
              value={workerId}
              onChange={(e) => {
                setWorkerId(e.target.value);
                const w = workers.find((x) => x.id === e.target.value);
                if (w && mode === "work") {
                  setLogType(w.defaultWageType);
                  setRate(String(w.defaultRate));
                }
              }}
              className="input-sunlit"
            >
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.nickname ? `(${w.nickname})` : ""}
                </option>
              ))}
            </select>
          </div>
          <ThaiDateInput
            label="วันที่"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
        </div>

        {mode === "advance" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">จำนวนเงินเบิกล่วงหน้า (บาท) *</label>
              <input
                type="number"
                required
                min={1}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="input-sunlit font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">หมายเหตุ</label>
              <input
                type="text"
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                className="input-sunlit"
              />
            </div>
          </div>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-sm font-semibold">รายละเอียดงาน *</label>
              <input
                type="text"
                required
                placeholder="เช่น ตัดหญ้าแปลงทุเรียน, พ่นยาข้าว..."
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                className="input-sunlit"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-semibold">ประเภทค่าแรง</label>
                <select
                  value={logType}
                  onChange={(e) => setLogType(e.target.value as LaborLogType)}
                  className="input-sunlit"
                >
                  <option value="daily">รายวัน</option>
                  <option value="contract_rai">เหมาต่อไร่</option>
                  <option value="contract_piece">เหมาต่อชิ้น</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  จำนวน ({logType === "daily" ? "วัน" : logType === "contract_rai" ? "ไร่" : "หน่วย"})
                </label>
                <input
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="input-sunlit font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">อัตรา (บ./หน่วย)</label>
                <input
                  type="number"
                  min={0}
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  className="input-sunlit font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold">ลงแปลง</label>
                <select
                  value={plotId}
                  onChange={(e) => {
                    setPlotId(e.target.value);
                    const fc = (cycles ?? []).find((c) => c.plotId === e.target.value);
                    setCycleId(fc?.id ?? "");
                  }}
                  className="input-sunlit"
                >
                  <option value="">งานส่วนกลางฟาร์ม</option>
                  {(plots ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {plotId && (
                <div>
                  <label className="mb-1 block text-sm font-semibold">รอบปลูก</label>
                  <select value={cycleId} onChange={(e) => setCycleId(e.target.value)} className="input-sunlit">
                    <option value="">ไม่ระบุรอบ</option>
                    {availableCycles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={payImmediately}
                onChange={(e) => setPayImmediately(e.target.checked)}
                className="h-5 w-5 accent-[var(--accent)]"
              />
              <span>จ่ายเงินสดทันที (ไม่นำไปหักเบิกล่วงหน้าในหน้าปิดยอด)</span>
            </label>

            <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm font-bold text-[var(--accent)]">
              รวมค่าแรงรายการนี้: {formatBaht(gross)} บาท
            </div>
          </>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            บันทึก
          </button>
        </div>
      </form>
    </Modal>
  );
}
