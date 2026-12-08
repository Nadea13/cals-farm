"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { formatBaht } from "@/domain/money";
import { LineSummaryCardModal, type LineCardData } from "@/components/share/LineSummaryCardModal";
import { HarvestSaleList } from "@/features/harvest/HarvestSaleList";
import { HarvestSaleModal } from "@/features/harvest/HarvestSaleModal";

export default function HarvestPage() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const sales = useSafeLiveQuery(
    async () => (await db.harvestSales.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const cycles = useSafeLiveQuery(async () => (await db.cycles.toArray()).filter(isNotDeleted), [], []);

  const [modalOpen, setModalOpen] = useState(false);
  const [lineCard, setLineCard] = useState<LineCardData | null>(null);

  const sortedSales = [...(sales ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const totalKg = sortedSales.reduce((s, x) => s + x.netWeightKg, 0);
  const totalNet = sortedSales.reduce((s, x) => s + x.netFarmerRevenue, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">บันทึกขายผลผลิต</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ปริมาณสุทธิรวม <strong className="font-mono-num">{totalKg.toLocaleString("th-TH")} กก.</strong> · รายรับสุทธิเข้าฟาร์ม{" "}
            <strong className="font-mono-num text-[var(--accent)]">{formatBaht(totalNet)} บาท</strong>
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-field btn-primary">
          <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>บันทึกขายผลผลิต</span>
        </button>
      </div>

      <HarvestSaleList
        sales={sortedSales}
        plots={plots ?? []}
        cycles={cycles ?? []}
        calendarMode={profile?.calendarMode ?? "BE"}
        onShareLine={setLineCard}
        onAdd={() => setModalOpen(true)}
      />

      <HarvestSaleModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <LineSummaryCardModal open={Boolean(lineCard)} onClose={() => setLineCard(null)} data={lineCard} />
    </div>
  );
}
