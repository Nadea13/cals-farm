"use client";

import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type {
  Debt,
  InventoryBaseUnit,
  InventoryCategory,
  InventoryItem,
  InventoryMovement,
  Transaction,
} from "@/db/types";
import { resolveLedgerFlags } from "@/domain/costing";
import { calculateWeightedAvgCost } from "@/domain/inventoryCosting";
import { formatBaht } from "@/domain/money";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface StockReceiveModalProps {
  open: boolean;
  onClose: () => void;
  preselectedItem?: InventoryItem | null;
}

export function StockReceiveModal({ open, onClose, preselectedItem }: StockReceiveModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const items = useSafeLiveQuery(
    async () => (await db.inventoryItems.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<InventoryCategory>("fertilizer");
  const [newBaseUnit, setNewBaseUnit] = useState<InventoryBaseUnit>("kg");
  const [newPackLabel, setNewPackLabel] = useState("กระสอบ 50 กก.");
  const [newPackSize, setNewPackSize] = useState("50");
  const [newReorderLevel, setNewReorderLevel] = useState("100");
  const [newNpk, setNewNpk] = useState("");

  const [date, setDate] = useState(getTodayIso());
  const [qtyAdded, setQtyAdded] = useState("50");
  const [unitPrice, setUnitPrice] = useState("18");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer" | "credit_shop">("cash");
  const [creditorName, setCreditorName] = useState("ร้านปุ๋ย-ยาใกล้บ้าน");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setDate(getTodayIso());
    if (preselectedItem) {
      setMode("existing");
      setSelectedItemId(preselectedItem.id);
      setUnitPrice(String(preselectedItem.avgUnitCost || 0));
    } else if ((items ?? []).length > 0) {
      setMode("existing");
      setSelectedItemId((items ?? [])[0].id);
      setUnitPrice(String((items ?? [])[0].avgUnitCost || 0));
    } else {
      setMode("new");
    }
    setQtyAdded("50");
    setPaymentMethod("cash");
    setNotes("");
  }, [open, preselectedItem, items]);

  const currentItem = (items ?? []).find((i) => i.id === selectedItemId);
  const qtyNum = Math.max(0, Number(qtyAdded) || 0);
  const priceNum = Math.max(0, Number(unitPrice) || 0);
  const totalBuy = qtyNum * priceNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0) return;

    await db.transaction(
      "rw",
      [db.inventoryItems, db.inventoryMovements, db.transactions, db.debts],
      async () => {
        let item: InventoryItem;
        if (mode === "new" || !currentItem) {
          if (!newName.trim()) return;
          const avgRes = calculateWeightedAvgCost(0, 0, qtyNum, priceNum);
          item = {
            ...createMeta(),
            name: newName.trim(),
            category: newCategory,
            baseUnit: newBaseUnit,
            packSizeLabel: newPackLabel.trim() || undefined,
            packSizeInBaseUnit: Math.max(1, Number(newPackSize) || 1),
            currentQty: avgRes.newQty,
            avgUnitCost: avgRes.newAvgUnitCost,
            reorderLevel: Math.max(0, Number(newReorderLevel) || 0),
            npkFormula: newNpk.trim() || undefined,
          };
          await db.inventoryItems.put(item);
        } else {
          const avgRes = calculateWeightedAvgCost(
            currentItem.currentQty,
            currentItem.avgUnitCost,
            qtyNum,
            priceNum
          );
          item = touchMeta({
            ...currentItem,
            currentQty: avgRes.newQty,
            avgUnitCost: avgRes.newAvgUnitCost,
          });
          await db.inventoryItems.put(item);
        }

        const flags = resolveLedgerFlags("inventory_purchase", paymentMethod);
        const movId = createMeta().id;
        const txId = createMeta().id;
        let debtId: string | null = null;

        if (paymentMethod === "credit_shop" && totalBuy > 0) {
          const debt: Debt = {
            ...createMeta(),
            creditorName: creditorName.trim() || "ร้านค้าเกษตร",
            debtType: "ag_shop_credit",
            title: `รับเข้าคลัง: ${item.name} (${qtyNum} ${item.baseUnit})`,
            principalAmount: Math.round(totalBuy * 100) / 100,
            remainingPrincipal: Math.round(totalBuy * 100) / 100,
            annualInterestRate: 0,
            startDate: date,
            status: "open",
          };
          await db.debts.put(debt);
          debtId = debt.id;
        }

        const tx: Transaction = {
          ...createMeta(txId),
          date,
          type: "expense",
          ledgerScope: "inventory_purchase",
          category:
            item.category === "chemical"
              ? "pesticide_herbicide"
              : item.category === "seed"
              ? "seed_seedling"
              : item.category === "fuel_oil"
              ? "fuel_energy"
              : "fertilizer",
          title: `ซื้อเข้าคลัง: ${item.name} (${qtyNum} ${item.baseUnit})`,
          amount: Math.round(totalBuy * 100) / 100,
          plotId: null,
          cycleId: null,
          paymentMethod,
          affectsCashflow: flags.affectsCashflow,
          affectsPlotCost: false, // Never count into plot cost until issued!
          debtId,
          inventoryMovementId: movId,
          attachmentIds: [],
          notes: notes.trim() || undefined,
        };
        await db.transactions.put(tx);

        const mov: InventoryMovement = {
          ...createMeta(movId),
          itemId: item.id,
          type: "purchase",
          date,
          qtyDelta: qtyNum,
          unitCost: priceNum,
          totalCost: Math.round(totalBuy * 100) / 100,
          transactionId: tx.id,
          supplierDebtId: debtId,
          notes: notes.trim() || undefined,
        };
        await db.inventoryMovements.put(mov);
      }
    );

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="รับปุ๋ย-ยา / วัสดุเข้าคลัง"
      subtitle="ซื้อเข้าคลังยังไม่นับเป็นต้นทุนแปลงจนกว่าจะเบิกไปใช้จริง (ป้องกันนับซ้ำ)"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("existing")}
            disabled={(items ?? []).length === 0}
            className={`btn-field border text-sm ${
              mode === "existing"
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            เพิ่มเข้าสินค้าเดิม
          </button>
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`btn-field border text-sm ${
              mode === "new"
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            + สร้างรายการสินค้าใหม่
          </button>
        </div>

        {mode === "existing" ? (
          <div>
            <label className="mb-1 block text-sm font-semibold">เลือกสินค้าในคลัง</label>
            <select
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                const found = (items ?? []).find((i) => i.id === e.target.value);
                if (found) setUnitPrice(String(found.avgUnitCost));
              }}
              className="input-sunlit"
            >
              {(items ?? []).map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} (คงเหลือ {i.currentQty} {i.baseUnit})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">ชื่อสินค้า *</label>
              <input
                type="text"
                required={mode === "new"}
                placeholder="เช่น ปุ๋ย 16-20-0, ไกลโฟเซต"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="input-sunlit"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">หมวดหมู่</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as InventoryCategory)}
                  className="input-sunlit"
                >
                  <option value="fertilizer">ปุ๋ย</option>
                  <option value="chemical">ยา/สารเคมี/ฮอร์โมน</option>
                  <option value="seed">เมล็ดพันธุ์</option>
                  <option value="fuel_oil">น้ำมัน/หล่อลื่น</option>
                  <option value="packaging">กระสอบ/เข่ง</option>
                  <option value="other">อื่นๆ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">หน่วยนับย่อย (Base Unit)</label>
                <select
                  value={newBaseUnit}
                  onChange={(e) => setNewBaseUnit(e.target.value as InventoryBaseUnit)}
                  className="input-sunlit"
                >
                  <option value="kg">กิโลกรัม (kg)</option>
                  <option value="ml">มิลลิลิตร/ซีซี (ml)</option>
                  <option value="liter">ลิตร (liter)</option>
                  <option value="gram">กรัม (gram)</option>
                  <option value="sack">กระสอบ (sack)</option>
                  <option value="bottle">ขวด (bottle)</option>
                  <option value="unit">ชิ้น/หน่วย</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">ชื่อบรรจุภัณฑ์</label>
                <input type="text" value={newPackLabel} onChange={(e) => setNewPackLabel(e.target.value)} className="input-sunlit" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">ขนาด/หน่วยใหญ่</label>
                <input type="number" min={1} value={newPackSize} onChange={(e) => setNewPackSize(e.target.value)} className="input-sunlit" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">เตือนใกล้หมดที่</label>
                <input type="number" min={0} value={newReorderLevel} onChange={(e) => setNewReorderLevel(e.target.value)} className="input-sunlit" />
              </div>
            </div>
            {newCategory === "fertilizer" && (
              <div>
                <label className="mb-1 block text-xs font-semibold">สูตร NPK (ถ้ามี)</label>
                <input type="text" placeholder="เช่น 16-20-0" value={newNpk} onChange={(e) => setNewNpk(e.target.value)} className="input-sunlit" />
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">
              จำนวนรับเข้า ({mode === "existing" ? currentItem?.baseUnit : newBaseUnit})
            </label>
            <input
              type="number"
              required
              min={0.01}
              step="0.01"
              value={qtyAdded}
              onChange={(e) => setQtyAdded(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ราคาต่อหน่วยย่อย (บ.)</label>
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="input-sunlit font-bold"
            />
          </div>
          <ThaiDateInput
            label="วันที่รับเข้า"
            value={date}
            onChange={setDate}
            calendarMode={profile?.calendarMode ?? "BE"}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">วิธีจ่ายเงิน</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "cash" | "transfer" | "credit_shop")}
              className="input-sunlit"
            >
              <option value="cash">เงินสด</option>
              <option value="transfer">โอนเงิน</option>
              <option value="credit_shop">เซ็นเงินเชื่อร้านเกษตร</option>
            </select>
          </div>
          {paymentMethod === "credit_shop" && (
            <div>
              <label className="mb-1 block text-sm font-semibold">ชื่อร้านเจ้าหนี้</label>
              <input
                type="text"
                value={creditorName}
                onChange={(e) => setCreditorName(e.target.value)}
                className="input-sunlit"
              />
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm font-semibold text-[var(--accent)]">
          ยอดรับเข้าคลังรวม: {formatBaht(totalBuy, true)} บาท
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            บันทึกรับเข้าคลัง
          </button>
        </div>
      </form>
    </Modal>
  );
}
