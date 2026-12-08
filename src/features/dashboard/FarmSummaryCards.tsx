"use client";

import { ArrowUpRight, Landmark, Sprout, Wallet, Wheat } from "lucide-react";
import Link from "next/link";
import type { FarmSummary } from "@/domain/costing";
import { formatBaht } from "@/domain/money";

export function FarmSummaryCards({ summary }: { summary: FarmSummary }) {
  const cards = [
    {
      label: "ต้นทุนแปลงรวม",
      value: `${formatBaht(summary.totalPlotCost)} บ.`,
      meta: `รวมค่าใช้จ่ายส่วนกลาง ${formatBaht(summary.totalFarmOverhead)} บ.`,
      href: "/ledger",
      ariaLabel: "ไปหน้าสมุดบัญชีต้นทุน",
      icon: Sprout,
      valueClass: "text-[var(--text-primary)]",
      metaClass: "text-[var(--text-secondary)]",
    },
    {
      label: "รายรับผลผลิต",
      value: `${formatBaht(summary.totalFarmRevenue)} บ.`,
      meta: `กำไรสุทธิ ${summary.totalNetProfit >= 0 ? "+" : ""}${formatBaht(summary.totalNetProfit)} บ.`,
      href: "/harvest",
      ariaLabel: "ไปหน้าบันทึกขายผลผลิต",
      icon: Wheat,
      valueClass: "text-[var(--text-primary)]",
      metaClass:
        summary.totalNetProfit >= 0
          ? "text-[var(--semantic-positive)]"
          : "text-[var(--semantic-negative)]",
    },
    {
      label: "กระแสเงินสดสุทธิ",
      value: `${summary.netCashflow >= 0 ? "+" : ""}${formatBaht(summary.netCashflow)} บ.`,
      meta: `รับ ${formatBaht(summary.cashInflow)} · จ่าย ${formatBaht(summary.cashOutflow)} บ.`,
      href: "/ledger?tab=cashflow",
      ariaLabel: "ไปหน้ากระแสเงินสด",
      icon: Wallet,
      valueClass:
        summary.netCashflow >= 0 ? "text-[var(--accent)]" : "text-[var(--semantic-warning)]",
      metaClass: "text-[var(--text-secondary)]",
    },
    {
      label: "หนี้เชื่อและ ธ.ก.ส.",
      value: `${formatBaht(summary.totalOpenDebt)} บ.`,
      meta: "แยกจากต้นทุนแปลงเพื่อกันนับซ้ำ",
      href: "/ledger?tab=debts",
      ariaLabel: "ไปหน้าหนี้เงินเชื่อและ ธ.ก.ส.",
      icon: Landmark,
      valueClass: "text-[var(--semantic-warning)]",
      metaClass: "text-[var(--text-secondary)]",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="surface-card flex flex-col justify-between p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/60 text-[var(--text-secondary)] sm:h-9 sm:w-9">
                <Icon aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              </span>

              <Link
                href={card.href}
                aria-label={card.ariaLabel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--action-circle-bg)] text-[var(--action-circle-fg)] transition-opacity hover:opacity-85 sm:h-9 sm:w-9"
              >
                <ArrowUpRight aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-3">
              <div className="truncate text-xs font-medium text-[var(--text-secondary)]">
                {card.label}
              </div>
              <div className={`font-display-num mt-1 text-xl font-semibold leading-tight sm:text-[28px] ${card.valueClass}`}>
                {card.value}
              </div>
            </div>

            <div className={`font-mono-num mt-2 truncate text-[11px] leading-snug sm:text-xs ${card.metaClass}`}>
              {card.meta}
            </div>
          </div>
        );
      })}
    </div>
  );
}
