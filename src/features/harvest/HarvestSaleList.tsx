"use client";

import { Plus, Share2, Trash2 } from "lucide-react";
import { softDeleteMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { Cycle, HarvestSale, Plot } from "@/db/types";
import { getShareRecipientLabel } from "@/domain/harvestMath";
import { formatBaht } from "@/domain/money";
import { formatThaiDate } from "@/domain/thaiDate";
import type { LineCardData } from "@/components/share/LineSummaryCardModal";

export function HarvestSaleList({
  sales,
  plots,
  cycles,
  calendarMode,
  onShareLine,
  onAdd,
}: {
  sales: HarvestSale[];
  plots: Plot[];
  cycles: Cycle[];
  calendarMode: "BE" | "CE";
  onShareLine: (card: LineCardData) => void;
  onAdd?: () => void;
}) {
  const plotMap = new Map(plots.map((p) => [p.id, p.name]));
  const cycleMap = new Map(cycles.map((c) => [c.id, c.name]));

  if (sales.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
        <p className="text-base font-medium text-[var(--text-secondary)]">
          ยังไม่มีประวัติการขายผลผลิต
        </p>
        {onAdd && (
          <button type="button" onClick={onAdd} className="btn-field btn-primary">
            <Plus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>บันทึกขายผลผลิตครั้งแรก</span>
          </button>
        )}
      </div>
    );
  }

  const buildCard = (sale: HarvestSale) => {
    const plotName = plotMap.get(sale.plotId) ?? "-";
    const cycleName = cycleMap.get(sale.cycleId) ?? "-";
    const shareLabel = `ส่วนแบ่ง${getShareRecipientLabel(sale.shareRecipient)}`;
    const lines = [
      `🌾 ใบสรุปขายผลผลิต: ${cycleName}`,
      `📍 แปลง: ${plotName} | ผู้ซื้อ: ${sale.buyerName}`,
      `📅 วันที่: ${formatThaiDate(sale.date, calendarMode)}`,
      `⚖️ น้ำหนักสุทธิ: ${sale.netWeightKg.toLocaleString("th-TH")} กก. x ${formatBaht(sale.pricePerKg, true)} บ.`,
      `💰 ยอดรวม: ${formatBaht(sale.grossRevenue)} บ.`,
      `📉 ค่าขนส่ง/นายหน้า/อื่นๆ: -${formatBaht(sale.transportCost + sale.brokerFee + sale.otherDeduction)} บ.`,
      sale.landownerShareAmount > 0 ? `🤝 ${shareLabel}: -${formatBaht(sale.landownerShareAmount)} บ.` : "",
      `✅ รับสุทธิเข้าฟาร์ม: ${formatBaht(sale.netFarmerRevenue)} บาท`,
    ].filter(Boolean);

    onShareLine({
      badge: "ใบรับเงินขายผลผลิต",
      title: `${sale.buyerName} • ${cycleName}`,
      subtitle: `${formatThaiDate(sale.date, calendarMode)} • ${sale.gradeOrVariety}`,
      rows: [
        { label: "น้ำหนักสุทธิ", value: `${sale.netWeightKg.toLocaleString("th-TH")} กก.` },
        { label: "ราคาขายเฉลี่ย", value: `${formatBaht(sale.pricePerKg, true)} บ./กก.` },
        { label: "ยอดขายก่อนหัก", value: `${formatBaht(sale.grossRevenue)} บาท` },
        {
          label: "ค่าขนส่ง/นายหน้า/อื่นๆ",
          value: `-${formatBaht(sale.transportCost + sale.brokerFee + sale.otherDeduction)} บาท`,
          highlight: "red",
        },
        ...(sale.landownerShareAmount > 0
          ? [
              {
                label: shareLabel,
                value: `-${formatBaht(sale.landownerShareAmount)} บาท`,
                highlight: "amber" as const,
              },
            ]
          : []),
        { label: "รายรับสุทธิเข้าฟาร์ม", value: `${formatBaht(sale.netFarmerRevenue)} บาท`, highlight: "green" },
      ],
      footerNote: "บันทึกโดยแอป Cals Farm",
      plainText: lines.join("\n"),
      fileName: `ใบขาย-${sale.buyerName}-${sale.date}`,
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {sales.map((sale) => (
        <div key={sale.id} className="surface-card p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-xs font-medium text-[var(--text-secondary)]">
                  {formatThaiDate(sale.date, calendarMode)}
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]">
                  {cycleMap.get(sale.cycleId) ?? "-"}
                </span>
                <span className="rounded-full bg-[var(--bg-raised)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                  {sale.paymentReceived === "pending" ? "ค้างรับเงิน" : sale.paymentReceived === "cash" ? "เงินสด" : "โอนแล้ว"}
                </span>
                {sale.landownerShareAmount > 0 && (
                  <span className="font-mono-num rounded-full bg-[var(--semantic-warning-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--semantic-warning)]">
                    หักส่วนแบ่ง{getShareRecipientLabel(sale.shareRecipient)} -{formatBaht(sale.landownerShareAmount)} บ.
                  </span>
                )}
              </div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">{sale.buyerName}</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {plotMap.get(sale.plotId) ?? "-"} • {sale.gradeOrVariety} • สุทธิ{" "}
                <strong className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {sale.netWeightKg.toLocaleString("th-TH")} กก.
                </strong>{" "}
                @{" "}
                <span className="font-mono-num">
                  {formatBaht(sale.pricePerKg, true)} บ./กก.
                </span>
              </p>
            </div>

            <div className="flex flex-col items-end gap-2.5">
              <div className="text-right">
                <div className="text-xs text-[var(--text-secondary)]">รายรับสุทธิ</div>
                <div className="font-display-num text-lg font-semibold text-[var(--accent)]">
                  +{formatBaht(sale.netFarmerRevenue)} บ.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => buildCard(sale)}
                  className="btn-field h-10 min-h-0 border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3.5 text-xs text-[var(--accent)]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>การ์ด LINE</span>
                </button>
                <button
                  type="button"
                  onClick={() => db.harvestSales.put(softDeleteMeta(sale))}
                  aria-label="ลบรายการขาย"
                  className="btn-field btn-danger h-10 w-10 min-h-0 shrink-0 p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
