"use client";

import type { InventoryItem, InventoryMovement, Plot } from "@/db/types";
import { formatBaht } from "@/domain/money";
import { formatThaiDate } from "@/domain/thaiDate";

export function InventoryMovementHistory({
  movements,
  items,
  plots,
  calendarMode,
}: {
  movements: InventoryMovement[];
  items: InventoryItem[];
  plots: Plot[];
  calendarMode: "BE" | "CE";
}) {
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const plotMap = new Map(plots.map((p) => [p.id, p.name]));

  const sorted = [...movements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  if (sorted.length === 0) {
    return (
      <div className="surface-card p-6 text-center text-sm text-[var(--text-secondary)] sm:p-8">
        ยังไม่มีประวัติรับเข้า-เบิกออกคลังสต็อก
      </div>
    );
  }

  return (
    <div className="surface-card overflow-hidden">
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">ประวัติความเคลื่อนไหวคลัง (ล่าสุด)</h2>
      </div>
      <div className="divide-y divide-[var(--border-hairline)]">
        {sorted.map((m) => {
          const item = itemMap.get(m.itemId);
          const isIn = m.qtyDelta > 0;
          return (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-6 sm:py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                    {formatThaiDate(m.date, calendarMode)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      m.type === "purchase"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : m.type === "usage"
                        ? "bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]"
                        : "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    }`}
                  >
                    {m.type === "purchase" ? "รับเข้า" : m.type === "usage" ? "เบิกใช้แปลง" : "ปรับยอด"}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-[var(--text-primary)]">{item?.name ?? "สินค้า"}</div>
                {m.plotId && (
                  <div className="mt-0.5 text-xs text-[var(--accent)]">ใช้ที่: {plotMap.get(m.plotId) ?? "-"}</div>
                )}
              </div>

              <div className="text-right">
                <div className={`font-mono-num font-semibold ${isIn ? "text-[var(--accent)]" : "text-[var(--semantic-warning)]"}`}>
                  {isIn ? "+" : ""}
                  {m.qtyDelta.toLocaleString("th-TH")} {item?.baseUnit ?? ""}
                </div>
                <div className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                  มูลค่า {formatBaht(m.totalCost)} บ.
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
