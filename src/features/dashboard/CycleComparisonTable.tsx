"use client";

import Link from "next/link";
import type { Cycle, Plot } from "@/db/types";
import { formatThaiArea } from "@/domain/area";
import type { CycleMetrics } from "@/domain/costing";
import { formatBaht } from "@/domain/money";

export interface CycleComparisonRow {
  cycle: Cycle;
  plot?: Plot;
  metrics: CycleMetrics;
}

export function CycleComparisonTable({ rows }: { rows: CycleComparisonRow[] }) {
  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            บัญชีเปรียบเทียบรอบปลูกและรุ่นเก็บเกี่ยว
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            เปรียบเทียบต้นทุนต่อไร่ ราคาขายคุ้มทุน และกำไรสุทธิรายรอบ
          </p>
        </div>
        <span className="font-mono-num text-xs text-[var(--text-muted)]">
          {rows.length} รอบ
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="p-8 text-center text-sm text-[var(--text-muted)]">
          ยังไม่มีรอบปลูก กด &ldquo;แปลง &amp; รอบปลูก&rdquo; เพื่อเริ่มสร้างรอบแรก
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-xs font-medium text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">รอบปลูก / แปลง</th>
                <th className="px-3 py-3">สถานะ</th>
                <th className="px-3 py-3 text-right">ต้นทุนรวม</th>
                <th className="px-3 py-3 text-right">ต้นทุน/ไร่</th>
                <th className="px-3 py-3 text-right">ราคาคุ้มทุน</th>
                <th className="px-3 py-3 text-right">รายรับจริง</th>
                <th className="px-5 py-3 text-right">กำไรสุทธิ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rows.map(({ cycle, plot, metrics }) => {
                const clearsTarget =
                  metrics.breakevenPricePerKg !== null &&
                  cycle.targetPricePerKg >= metrics.breakevenPricePerKg;

                const statusDotColor =
                  cycle.status === "closed"
                    ? "bg-[var(--text-muted)]"
                    : cycle.status === "harvesting"
                    ? "bg-[var(--semantic-warning)]"
                    : "bg-[var(--accent)]";

                const statusText =
                  cycle.status === "closed"
                    ? "ปิดรอบแล้ว"
                    : cycle.status === "harvesting"
                    ? "กำลังขาย"
                    : "กำลังทำ";

                return (
                  <tr key={cycle.id} className="transition-colors hover:bg-[var(--bg-raised)]/60">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/plots/${cycle.plotId}`}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline"
                      >
                        {cycle.name}
                      </Link>
                      <div className="font-mono-num mt-0.5 text-xs text-[var(--text-muted)]">
                        {plot?.name ?? "-"} · {plot ? formatThaiArea(plot.areaSqWah) : "-"}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <span className={`status-dot ${statusDotColor}`} aria-hidden="true" />
                        <span>{statusText}</span>
                      </span>
                    </td>
                    <td className="font-mono-num px-3 py-3.5 text-right font-medium text-[var(--text-primary)]">
                      {formatBaht(metrics.totalCost)} บ.
                    </td>
                    <td className="font-mono-num px-3 py-3.5 text-right text-[var(--text-secondary)]">
                      {metrics.costPerRai !== null ? `${formatBaht(metrics.costPerRai)} บ.` : "-"}
                    </td>
                    <td className="font-mono-num px-3 py-3.5 text-right">
                      <span className="font-medium text-[var(--text-primary)]">
                        {metrics.breakevenPricePerKg !== null
                          ? `${formatBaht(metrics.breakevenPricePerKg, true)} บ./กก.`
                          : "-"}
                      </span>
                      {metrics.breakevenPricePerKg !== null && (
                        <div
                          className={`text-[11px] ${
                            clearsTarget
                              ? "text-[var(--semantic-positive)]"
                              : "text-[var(--semantic-negative)]"
                          }`}
                        >
                          {clearsTarget ? "ต่ำกว่าราคาเป้า" : "สูงกว่าราคาเป้า"}
                        </div>
                      )}
                    </td>
                    <td className="font-mono-num px-3 py-3.5 text-right text-[var(--text-primary)]">
                      {formatBaht(metrics.actualRevenue)} บ.
                    </td>
                    <td
                      className={`font-mono-num px-5 py-3.5 text-right font-medium ${
                        metrics.netProfit >= 0
                          ? "text-[var(--semantic-positive)]"
                          : "text-[var(--semantic-negative)]"
                      }`}
                    >
                      {metrics.netProfit >= 0 ? "+" : ""}
                      {formatBaht(metrics.netProfit)} บ.
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
