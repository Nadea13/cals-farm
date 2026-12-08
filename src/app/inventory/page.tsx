"use client";

import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, PackagePlus } from "lucide-react";
import { useState } from "react";
import { isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { InventoryItem } from "@/db/types";
import { formatBaht } from "@/domain/money";
import { InventoryMovementHistory } from "@/features/inventory/InventoryMovementHistory";
import { StockIssueModal } from "@/features/inventory/StockIssueModal";
import { StockReceiveModal } from "@/features/inventory/StockReceiveModal";

const INV_CAT_LABEL: Record<InventoryItem["category"], string> = {
  fertilizer: "ปุ๋ย",
  chemical: "ยา/ฮอร์โมน",
  seed: "เมล็ดพันธุ์",
  fuel_oil: "น้ำมัน",
  packaging: "บรรจุภัณฑ์",
  other: "อื่นๆ",
};

export default function InventoryPage() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const items = useSafeLiveQuery(
    async () => (await db.inventoryItems.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const movements = useSafeLiveQuery(
    async () => (await db.inventoryMovements.toArray()).filter(isNotDeleted),
    [],
    []
  );
  const plots = useSafeLiveQuery(async () => (await db.plots.toArray()).filter(isNotDeleted), [], []);

  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiveItem, setReceiveItem] = useState<InventoryItem | null>(null);
  const [issueItem, setIssueItem] = useState<InventoryItem | null>(null);

  const totalStockValue = (items ?? []).reduce((s, i) => s + i.currentQty * i.avgUnitCost, 0);
  const lowCount = (items ?? []).filter((i) => i.currentQty <= i.reorderLevel).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            คลังสต็อกปุ๋ย-ยา &amp; วัสดุเกษตร
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            มูลค่าคงคลังรวม{" "}
            <strong className="font-mono-num font-semibold text-[var(--accent)]">
              {formatBaht(totalStockValue)} บาท
            </strong>
            {lowCount > 0 && (
              <span className="ml-2 font-medium text-[var(--semantic-warning)]">
                · ใกล้หมด {lowCount} รายการ
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setReceiveItem(null);
            setReceiveOpen(true);
          }}
          className="btn-field btn-primary"
        >
          <PackagePlus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>รับของเข้าคลัง</span>
        </button>
      </div>

      {(items ?? []).length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <p className="text-base font-medium text-[var(--text-secondary)]">
            ยังไม่มีสินค้าในคลังสต็อก
          </p>
          <button
            type="button"
            onClick={() => {
              setReceiveItem(null);
              setReceiveOpen(true);
            }}
            className="btn-field btn-primary"
          >
            <PackagePlus aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>รับของเข้าคลังรายการแรก</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          {(items ?? []).map((item) => {
            const isLow = item.currentQty <= item.reorderLevel;
            const packCount =
              item.packSizeInBaseUnit > 0 ? item.currentQty / item.packSizeInBaseUnit : 0;

            return (
              <div
                key={item.id}
                className={`surface-card flex flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-6 ${
                  isLow ? "!border-[var(--semantic-warning)]" : ""
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                        {INV_CAT_LABEL[item.category]}
                      </span>
                      {item.npkFormula && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                          NPK {item.npkFormula}
                        </span>
                      )}
                      {isLow && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--semantic-warning-soft)] px-2.5 py-1 text-xs font-medium text-[var(--semantic-warning)]">
                          <AlertTriangle aria-hidden="true" strokeWidth={1.5} className="h-3 w-3" />
                          <span>ใกล้หมด</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.name}</h3>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 py-3.5 text-center">
                    <div className="px-2 sm:px-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">คงเหลือ</div>
                      <div className="font-mono-num mt-1 text-base font-semibold text-[var(--accent)]">
                        {item.currentQty.toLocaleString("th-TH")} {item.baseUnit}
                      </div>
                      {item.packSizeLabel && (
                        <div className="font-mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
                          (~{packCount.toFixed(1)} {item.packSizeLabel.split(" ")[0]})
                        </div>
                      )}
                    </div>
                    <div className="px-2 sm:px-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">ต้นทุนเฉลี่ย</div>
                      <div className="font-mono-num mt-1 text-sm font-semibold text-[var(--text-primary)]">
                        {formatBaht(item.avgUnitCost, true)} บ./{item.baseUnit}
                      </div>
                    </div>
                    <div className="px-2 sm:px-3">
                      <div className="text-[11px] text-[var(--text-secondary)]">มูลค่าคงคลัง</div>
                      <div className="font-mono-num mt-1 text-sm font-semibold text-[var(--text-primary)]">
                        {formatBaht(item.currentQty * item.avgUnitCost)} บ.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setReceiveItem(item);
                      setReceiveOpen(true);
                    }}
                    className="btn-field btn-secondary"
                  >
                    <ArrowDownToLine aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
                    <span>ซื้อเติม</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssueItem(item)}
                    className="btn-field btn-primary"
                  >
                    <ArrowUpFromLine aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                    <span>เบิกใช้ลงแปลง</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <InventoryMovementHistory
        movements={movements ?? []}
        items={items ?? []}
        plots={plots ?? []}
        calendarMode={profile?.calendarMode ?? "BE"}
      />

      <StockReceiveModal
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        preselectedItem={receiveItem}
      />
      <StockIssueModal open={Boolean(issueItem)} onClose={() => setIssueItem(null)} item={issueItem} />
    </div>
  );
}
