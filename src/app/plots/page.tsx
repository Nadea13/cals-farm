"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Plot } from "@/db/types";
import { formatThaiArea } from "@/domain/area";
import { calculateOverheadAllocation } from "@/domain/costing";
import { PlotCard } from "@/features/plots/PlotCard";
import { PlotFormModal } from "@/features/plots/PlotFormModal";

export default function PlotsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<Plot | null>(null);

  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const totalAreaSqWah = (plots ?? []).reduce((s, p) => s + p.areaSqWah, 0);
  const overheadTotal = (transactions ?? [])
    .filter((t) => t.affectsPlotCost && t.type === "expense" && t.ledgerScope === "farm_overhead")
    .reduce((s, t) => s + t.amount, 0);
  const overheadByPlot = calculateOverheadAllocation(
    overheadTotal,
    plots ?? [],
    profile?.overheadAllocationMethod ?? "area"
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            แปลงเพาะปลูก &amp; รอบผลิต
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ทั้งหมด <span className="font-mono-num font-medium text-[var(--text-primary)]">{(plots ?? []).length}</span> แปลง · พื้นที่รวม{" "}
            <strong className="font-semibold text-[var(--accent)]">{formatThaiArea(totalAreaSqWah)}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingPlot(null);
            setModalOpen(true);
          }}
          className="btn-field btn-primary"
        >
          <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>เพิ่มแปลงใหม่</span>
        </button>
      </div>

      {(plots ?? []).length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <p className="text-base font-medium text-[var(--text-secondary)]">
            ยังไม่มีแปลงเพาะปลูกในฟาร์ม
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingPlot(null);
              setModalOpen(true);
            }}
            className="btn-field btn-primary"
          >
            <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>สร้างแปลงแรกของคุณ</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {(plots ?? []).map((plot) => {
            const plotCycles = (cycles ?? []).filter((c) => c.plotId === plot.id);
            const plotTx = (transactions ?? []).filter((t) => t.plotId === plot.id && t.affectsPlotCost);
            const directCost = plotTx
              .filter((t) => t.type === "expense")
              .reduce((s, t) => s + t.amount, 0);
            const totalRevenue = plotTx
              .filter((t) => t.type === "income")
              .reduce((s, t) => s + t.amount, 0);
            return (
              <PlotCard
                key={plot.id}
                plot={plot}
                cycles={plotCycles}
                totalCost={directCost + (overheadByPlot[plot.id] ?? 0)}
                totalRevenue={totalRevenue}
                onEdit={(p) => {
                  setEditingPlot(p);
                  setModalOpen(true);
                }}
              />
            );
          })}
        </div>
      )}

      <PlotFormModal open={modalOpen} onClose={() => setModalOpen(false)} editingPlot={editingPlot} />
    </div>
  );
}
