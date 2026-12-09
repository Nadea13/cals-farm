"use client";

import { ArrowRight, Edit3, Sprout, TreeDeciduous } from "lucide-react";
import Link from "next/link";
import type { Cycle, Plot } from "@/db/types";
import { formatThaiArea } from "@/domain/area";
import { formatBaht } from "@/domain/money";

interface PlotCardProps {
  plot: Plot;
  cycles: Cycle[];
  totalCost: number;
  totalRevenue: number;
  onEdit: (plot: Plot) => void;
}

const ENTERPRISE_LABEL: Record<Plot["enterpriseType"], string> = {
  annual_crop: "พืชตามรอบ/นา/ไร่",
  perennial: "ไม้ยืนต้น/สวนผลไม้",
  mixed: "เกษตรผสมผสาน",
  livestock: "ปศุสัตว์",
  aquaculture: "ประมง",
};

const OWNERSHIP_LABEL: Record<Plot["ownership"], string> = {
  owned: "ที่ดินตนเอง",
  rented: "เช่าที่ดิน",
  shared_profit: "แบ่งผลผลิตเจ้าของที่",
  shared_worker: "แบ่งผลผลิตลูกจ้าง",
};

export function PlotCard({ plot, cycles, totalCost, totalRevenue, onEdit }: PlotCardProps) {
  const activeCycles = cycles.filter((c) => c.status !== "closed");
  const net = totalRevenue - totalCost;
  const Icon = plot.enterpriseType === "perennial" ? TreeDeciduous : Sprout;

  return (
    <div className="surface-card flex flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-6">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--accent)]">
              <Icon aria-hidden="true" strokeWidth={1.5} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">{plot.name}</h3>
              <p className="font-mono-num mt-0.5 text-xs font-medium text-[var(--accent)]">
                {formatThaiArea(plot.areaSqWah)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onEdit(plot)}
            className="btn-field btn-secondary !min-h-0 h-9 w-9 shrink-0 !rounded-full !p-0"
            aria-label={`แก้ไข ${plot.name}`}
          >
            <Edit3 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-full bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
            {ENTERPRISE_LABEL[plot.enterpriseType]}
          </span>
          <span className="inline-flex items-center rounded-full bg-[var(--semantic-warning-soft)] px-2.5 py-1 text-xs font-medium text-[var(--semantic-warning)]">
            {OWNERSHIP_LABEL[plot.ownership]}
            {(plot.ownership === "shared_profit" || plot.ownership === "shared_worker") &&
            (plot.sharePercent ?? 0) > 0
              ? ` ${plot.sharePercent}%`
              : ""}
          </span>
          {!plot.isActive && (
            <span className="inline-flex items-center rounded-full bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              พักแปลง
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 py-3.5 text-center">
          <div className="px-2 sm:px-3">
            <div className="text-[11px] text-[var(--text-secondary)]">รอบดำเนินการ</div>
            <div className="font-mono-num mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {activeCycles.length} รอบ
            </div>
          </div>
          <div className="px-2 sm:px-3">
            <div className="text-[11px] text-[var(--text-secondary)]">ต้นทุนรวม</div>
            <div className="font-mono-num mt-1 text-sm font-semibold text-[var(--semantic-negative)]">
              {formatBaht(totalCost)} บ.
            </div>
          </div>
          <div className="px-2 sm:px-3">
            <div className="text-[11px] text-[var(--text-secondary)]">ผลต่างสุทธิ</div>
            <div
              className={`font-mono-num mt-1 text-sm font-semibold ${
                net >= 0 ? "text-[var(--semantic-positive)]" : "text-[var(--semantic-warning)]"
              }`}
            >
              {net >= 0 ? "+" : ""}
              {formatBaht(net)} บ.
            </div>
          </div>
        </div>
      </div>

      <Link href={`/plots/${plot.id}`} className="btn-field btn-secondary w-full">
        <span>ดูรอบปลูกและจุดคุ้มทุน</span>
        <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
      </Link>
    </div>
  );
}
