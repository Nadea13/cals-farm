"use client";

import { ArrowLeft, Edit3, Plus, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { isNotDeleted, softDeleteMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Cycle } from "@/db/types";
import { formatThaiArea } from "@/domain/area";
import { calculateCycleMetrics, calculateOverheadAllocation } from "@/domain/costing";
import { getShareRecipientLabel } from "@/domain/harvestMath";
import { formatBaht } from "@/domain/money";
import { formatThaiDate } from "@/domain/thaiDate";
import { LineSummaryCardModal, type LineCardData } from "@/components/share/LineSummaryCardModal";
import { CycleFormModal } from "@/features/plots/CycleFormModal";
import { PlotFormModal } from "@/features/plots/PlotFormModal";

const STATUS_BADGE: Record<Cycle["status"], { label: string; cls: string }> = {
  planning: { label: "วางแผน", cls: "bg-[var(--bg-raised)] text-[var(--text-secondary)]" },
  active: { label: "กำลังทำ", cls: "bg-[var(--accent-soft)] text-[var(--accent)]" },
  harvesting: { label: "กำลังเก็บเกี่ยว", cls: "bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]" },
  closed: { label: "ปิดรอบแล้ว", cls: "bg-[var(--bg-raised)] text-[var(--text-secondary)]" },
};

export default function PlotDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const plotId = params?.id;

  const [editPlotOpen, setEditPlotOpen] = useState(false);
  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<Cycle | null>(null);
  const [lineCard, setLineCard] = useState<LineCardData | null>(null);

  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const allPlots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);
  const plot = (allPlots ?? []).find((p) => p.id === plotId);
  const cycles = useSafeLiveQuery(
    async () => (await db.cycles.where("plotId").equals(plotId ?? "").toArray()).filter(isNotDeleted),
    [plotId],
    []
  );
  const transactions = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted),
    [],
    []
  );

  if (!plot) {
    return (
      <div className="card-sunlit space-y-3 p-6 text-center">
        <p className="font-semibold text-[var(--text-secondary)]">ไม่พบข้อมูลแปลงที่เลือก</p>
        <Link href="/plots" className="btn-field bg-[var(--accent)] px-4 text-[var(--accent-fg)]">
          กลับหน้ารายการแปลง
        </Link>
      </div>
    );
  }

  const overheadTotal = (transactions ?? [])
    .filter((t) => t.affectsPlotCost && t.type === "expense" && t.ledgerScope === "farm_overhead")
    .reduce((s, t) => s + t.amount, 0);
  const overheadByPlot = calculateOverheadAllocation(
    overheadTotal,
    allPlots ?? [],
    profile?.overheadAllocationMethod ?? "area"
  );
  const plotOverhead = overheadByPlot[plot.id] ?? 0;

  const activeCycleCount = (cycles ?? []).filter((c) => c.status !== "closed").length || 1;
  const overheadPerActiveCycle = plotOverhead / activeCycleCount;

  const handleArchivePlot = async () => {
    await db.plots.put(softDeleteMeta(plot));
    router.push("/plots");
  };

  const handleArchiveCycle = async (cycle: Cycle) => {
    await db.cycles.put(softDeleteMeta(cycle));
  };

  const openLineSummary = (cycle: Cycle) => {
    const alloc = cycle.status === "closed" ? 0 : overheadPerActiveCycle;
    const m = calculateCycleMetrics(cycle, plot, transactions ?? [], alloc);
    const lines = [
      `🌱 สรุปต้นทุน-กำไร: ${cycle.name}`,
      `📍 แปลง: ${plot.name} (${formatThaiArea(plot.areaSqWah)})`,
      `💰 ต้นทุนรวม: ${formatBaht(m.totalCost)} บาท (${m.costPerRai !== null ? `${formatBaht(m.costPerRai)} บ./ไร่` : "-"})`,
      `🌾 รายรับขายจริง: ${formatBaht(m.actualRevenue)} บาท`,
      `📊 กำไร/ขาดทุนสุทธิ: ${m.netProfit >= 0 ? "+" : ""}${formatBaht(m.netProfit)} บาท`,
      `⚖️ ราคาขายคุ้มทุน: ${m.breakevenPricePerKg !== null ? `${formatBaht(m.breakevenPricePerKg, true)} บาท/กก.` : "ยังไม่ระบุเป้าผลผลิต"}`,
    ];
    setLineCard({
      badge: `แปลง ${plot.name}`,
      title: cycle.name,
      subtitle: `${cropLabel(cycle)} • ${formatThaiArea(plot.areaSqWah)}`,
      rows: [
        { label: "ต้นทุนตรงในแปลง", value: `${formatBaht(m.directCost)} บาท` },
        { label: "ค่าใช้จ่ายส่วนกลางปันส่วน", value: `${formatBaht(m.allocatedOverhead)} บาท` },
        { label: "ต้นทุนรวมทั้งหมด", value: `${formatBaht(m.totalCost)} บาท`, highlight: "red" },
        {
          label: "ต้นทุนเฉลี่ยต่อไร่",
          value: m.costPerRai !== null ? `${formatBaht(m.costPerRai)} บาท/ไร่` : "-",
        },
        {
          label: "ราคาขายคุ้มทุน (เป้า)",
          value: m.breakevenPricePerKg !== null ? `${formatBaht(m.breakevenPricePerKg, true)} บ./กก.` : "-",
          highlight: "amber",
        },
        { label: "รายรับจริงสะสม", value: `${formatBaht(m.actualRevenue)} บาท`, highlight: "green" },
        {
          label: "กำไร/ขาดทุนสุทธิ",
          value: `${m.netProfit >= 0 ? "+" : ""}${formatBaht(m.netProfit)} บาท`,
          highlight: m.netProfit >= 0 ? "green" : "red",
        },
      ],
      footerNote: "บันทึกและคำนวณโดยแอป Cals Farm",
      plainText: lines.join("\n"),
      fileName: `สรุป-${cycle.name}`,
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/plots"
            aria-label="กลับหน้ารายการแปลง"
            className="btn-field btn-ghost h-10 w-10 min-h-0 shrink-0 p-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold">{plot.name}</h1>
            <p className="text-sm font-semibold text-[var(--accent)]">
              {formatThaiArea(plot.areaSqWah)} {plot.soilType ? `• ${plot.soilType}` : ""}{" "}
              {plot.waterSource ? `• ${plot.waterSource}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditPlotOpen(true)}
            className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 text-sm"
          >
            <Edit3 className="h-4 w-4" />
            <span>แก้ไขแปลง</span>
          </button>
          <button
            type="button"
            onClick={handleArchivePlot}
            className="btn-field border border-[var(--border-hairline)] bg-[var(--semantic-negative-soft)] px-4 text-sm text-[var(--semantic-negative)]"
          >
            <Trash2 className="h-4 w-4" />
            <span>เก็บถาวร</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCycle(null);
              setCycleModalOpen(true);
            }}
            className="btn-field bg-[var(--accent)] px-5 text-sm text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>เปิดรอบปลูกใหม่</span>
          </button>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {(cycles ?? []).length === 0 ? (
          <div className="surface-card p-6 text-center text-sm text-[var(--text-secondary)] sm:p-8">
            ยังไม่มีรอบปลูกหรือรุ่นเก็บเกี่ยวในแปลงนี้ กด &ldquo;เปิดรอบปลูกใหม่&rdquo; เพื่อเริ่มบันทึกต้นทุนและจุดคุ้มทุน
          </div>
        ) : (
          (cycles ?? []).map((cycle) => {
            const alloc = cycle.status === "closed" ? 0 : overheadPerActiveCycle;
            const m = calculateCycleMetrics(cycle, plot, transactions ?? [], alloc);
            const badge = STATUS_BADGE[cycle.status];

            return (
              <div key={cycle.id} className="surface-card p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold">{cycle.name}</h2>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {cycle.isEstablishmentPhase && (
                        <span className="rounded-full bg-[var(--semantic-warning-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--semantic-warning)]">
                          ช่วงปลูกสร้าง
                        </span>
                      )}
                      {cycle.profitShareRule?.enabled && (
                        <span className="rounded-full bg-[var(--bg-raised)] px-2.5 py-0.5 text-xs font-bold text-[var(--text-secondary)]">
                          แบ่ง{getShareRecipientLabel(cycle.profitShareRule.shareWith)}{" "}
                          {cycle.profitShareRule.landownerPercent}%
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      พืช: {cycle.cropName} • เริ่ม{" "}
                      {formatThaiDate(cycle.startDate, profile?.calendarMode ?? "BE")} • เป้าผลผลิต{" "}
                      {cycle.targetYieldKg.toLocaleString("th-TH")} กก. @{" "}
                      {formatBaht(cycle.targetPricePerKg, true)} บ./กก.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openLineSummary(cycle)}
                      className="btn-field min-h-[40px] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-xs text-[var(--text-primary)]"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>การ์ด LINE</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCycle(cycle);
                        setCycleModalOpen(true);
                      }}
                      className="btn-field min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 text-xs"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>แก้ไข</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchiveCycle(cycle)}
                      aria-label="เก็บรอบปลูกถาวร"
                      className="btn-field btn-danger h-10 w-10 min-h-0 shrink-0 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
                  <MetricBox label="ต้นทุนตรง" value={`${formatBaht(m.directCost)} บ.`} />
                  <MetricBox label="ส่วนกลางปันส่วน" value={`${formatBaht(m.allocatedOverhead)} บ.`} />
                  <MetricBox label="ต้นทุนรวม" value={`${formatBaht(m.totalCost)} บ.`} tone="red" />
                  <MetricBox
                    label="ต้นทุน/ไร่"
                    value={m.costPerRai !== null ? `${formatBaht(m.costPerRai)} บ.` : "-"}
                  />
                  <MetricBox
                    label="ราคาขายคุ้มทุน"
                    value={
                      m.breakevenPricePerKg !== null
                        ? `${formatBaht(m.breakevenPricePerKg, true)} บ./กก.`
                        : "รอระบุเป้า"
                    }
                    tone="amber"
                  />
                  <MetricBox
                    label="ผลผลิตคุ้มทุน"
                    value={m.breakevenYieldKg !== null ? `${formatBaht(m.breakevenYieldKg)} กก.` : "-"}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-raised)] px-4 py-2.5 text-sm">
                  <span>
                    รายรับจริงสะสม:{" "}
                    <strong className="font-mono-num text-[var(--accent)]">{formatBaht(m.actualRevenue)} บาท</strong>
                  </span>
                  {m.expectedShareDeduction > 0 && (
                    <span className="text-xs text-[var(--semantic-warning)]">
                      เป้าสุทธิหลังหักส่วนแบ่ง:{" "}
                      <strong className="font-mono-num">{formatBaht(m.expectedRevenue)} บาท</strong>{" "}
                      (-{formatBaht(m.expectedShareDeduction)} บ.)
                    </span>
                  )}
                  <span>
                    กำไร/ขาดทุนจริง:{" "}
                    <strong className={`font-mono-num ${m.netProfit >= 0 ? "text-[var(--accent)]" : "text-[var(--semantic-negative)]"}`}>
                      {m.netProfit >= 0 ? "+" : ""}
                      {formatBaht(m.netProfit)} บาท
                    </strong>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <PlotFormModal
        open={editPlotOpen}
        onClose={() => setEditPlotOpen(false)}
        editingPlot={plot}
        onDeleted={() => router.push("/plots")}
      />
      <CycleFormModal
        open={cycleModalOpen}
        onClose={() => setCycleModalOpen(false)}
        plotId={plot.id}
        plot={plot}
        editingCycle={editingCycle}
        calendarMode={profile?.calendarMode ?? "BE"}
      />
      <LineSummaryCardModal open={Boolean(lineCard)} onClose={() => setLineCard(null)} data={lineCard} />
    </div>
  );
}

function cropLabel(cycle: Cycle): string {
  return cycle.cycleKind === "perennial_season" ? "รุ่นเก็บเกี่ยวไม้ยืนต้น" : "รอบปลูกพืชล้มลุก";
}

function MetricBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "red" | "amber" | "green";
}) {
  const color =
    tone === "red"
      ? "text-[var(--semantic-negative)]"
      : tone === "amber"
      ? "text-[var(--semantic-warning)]"
      : tone === "green"
      ? "text-[var(--accent)]"
      : "text-[var(--text-primary)]";
  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3 sm:p-3.5">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      <div className={`font-mono-num mt-1 text-sm font-semibold ${color}`}>{value}</div>
    </div>
  );
}
