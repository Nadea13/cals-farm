"use client";

import { useEffect, useState } from "react";
import { createMeta, touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { CropCategory, Cycle, CycleKind, CycleStatus } from "@/db/types";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface CycleFormModalProps {
  open: boolean;
  onClose: () => void;
  plotId: string;
  editingCycle?: Cycle | null;
  calendarMode?: "BE" | "CE";
}

export function CycleFormModal({
  open,
  onClose,
  plotId,
  editingCycle,
  calendarMode = "BE",
}: CycleFormModalProps) {
  const [name, setName] = useState("");
  const [cropCategory, setCropCategory] = useState<CropCategory>("rice");
  const [cropName, setCropName] = useState("");
  const [cycleKind, setCycleKind] = useState<CycleKind>("crop_cycle");
  const [isEstablishmentPhase, setIsEstablishmentPhase] = useState(false);
  const [startDate, setStartDate] = useState(getTodayIso());
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [targetYieldKg, setTargetYieldKg] = useState("5000");
  const [targetPricePerKg, setTargetPricePerKg] = useState("12");
  const [status, setStatus] = useState<CycleStatus>("active");
  const [shareEnabled, setShareEnabled] = useState(false);
  const [landownerPercent, setLandownerPercent] = useState("30");
  const [shareBasis, setShareBasis] = useState<"gross_revenue" | "net_after_direct_cost">("gross_revenue");
  const [partnerName, setPartnerName] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingCycle) {
      setName(editingCycle.name);
      setCropCategory(editingCycle.cropCategory);
      setCropName(editingCycle.cropName);
      setCycleKind(editingCycle.cycleKind);
      setIsEstablishmentPhase(editingCycle.isEstablishmentPhase);
      setStartDate(editingCycle.startDate);
      setExpectedEndDate(editingCycle.expectedEndDate ?? "");
      setTargetYieldKg(String(editingCycle.targetYieldKg));
      setTargetPricePerKg(String(editingCycle.targetPricePerKg));
      setStatus(editingCycle.status);
      setShareEnabled(Boolean(editingCycle.profitShareRule?.enabled));
      setLandownerPercent(String(editingCycle.profitShareRule?.landownerPercent ?? 30));
      setShareBasis(editingCycle.profitShareRule?.shareBasis ?? "gross_revenue");
      setPartnerName(editingCycle.profitShareRule?.partnerName ?? "");
      setNotes(editingCycle.notes ?? "");
    } else {
      setName("");
      setCropCategory("rice");
      setCropName("");
      setCycleKind("crop_cycle");
      setIsEstablishmentPhase(false);
      setStartDate(getTodayIso());
      setExpectedEndDate("");
      setTargetYieldKg("5000");
      setTargetPricePerKg("12");
      setStatus("active");
      setShareEnabled(false);
      setLandownerPercent("30");
      setShareBasis("gross_revenue");
      setPartnerName("");
      setNotes("");
    }
  }, [open, editingCycle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !cropName.trim()) return;

    const ownerPct = Math.min(100, Math.max(0, Number(landownerPercent) || 0));
    const profitShareRule = shareEnabled
      ? {
          enabled: true,
          landownerPercent: ownerPct,
          farmerPercent: 100 - ownerPct,
          shareBasis,
          partnerName: partnerName.trim() || undefined,
        }
      : undefined;

    const record: Cycle = editingCycle
      ? touchMeta({
          ...editingCycle,
          name: name.trim(),
          cropCategory,
          cropName: cropName.trim(),
          cycleKind,
          isEstablishmentPhase,
          startDate,
          expectedEndDate: expectedEndDate || undefined,
          targetYieldKg: Math.max(0, Number(targetYieldKg) || 0),
          targetPricePerKg: Math.max(0, Number(targetPricePerKg) || 0),
          status,
          profitShareRule,
          notes: notes.trim() || undefined,
        })
      : {
          ...createMeta(),
          plotId,
          name: name.trim(),
          cropCategory,
          cropName: cropName.trim(),
          cycleKind,
          isEstablishmentPhase,
          startDate,
          expectedEndDate: expectedEndDate || undefined,
          targetYieldKg: Math.max(0, Number(targetYieldKg) || 0),
          targetPricePerKg: Math.max(0, Number(targetPricePerKg) || 0),
          status,
          profitShareRule,
          notes: notes.trim() || undefined,
        };

    await db.cycles.put(record);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCycle ? "แก้ไขรอบปลูก / รุ่นเก็บเกี่ยว" : "เปิดรอบปลูก / รุ่นเก็บเกี่ยวใหม่"}
      subtitle="รองรับทั้งรอบปลูกพืชล้มลุกและรุ่นเก็บเกี่ยวรายปีของไม้ยืนต้น"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อรอบ/รุ่น *</label>
            <input
              type="text"
              required
              placeholder="เช่น ข้าวหอมมะลิ นาปี 69, ทุเรียน รุ่น 69"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อพืช/พันธุ์ *</label>
            <input
              type="text"
              required
              placeholder="เช่น ข้าวหอมมะลิ 105, หมอนทอง"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className="input-sunlit"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">รูปแบบการผลิต</label>
            <select
              value={cycleKind}
              onChange={(e) => setCycleKind(e.target.value as CycleKind)}
              className="input-sunlit"
            >
              <option value="crop_cycle">รอบปลูก (พืชล้มลุก/นา/ไร่/ผัก)</option>
              <option value="perennial_season">รุ่นเก็บเกี่ยว/รายปี (ไม้ผล/ยาง/ปาล์ม)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">กลุ่มพืช</label>
            <select
              value={cropCategory}
              onChange={(e) => setCropCategory(e.target.value as CropCategory)}
              className="input-sunlit"
            >
              <option value="rice">นาข้าว</option>
              <option value="field_crop">พืชไร่ (มัน/อ้อย/ข้าวโพด)</option>
              <option value="orchard">สวนผลไม้ (ทุเรียน/ลำไย/มะม่วง)</option>
              <option value="rubber_palm">ยางพารา / ปาล์มน้ำมัน</option>
              <option value="vegetable">ผักสวนครัว/โรงเรือน</option>
              <option value="other">อื่นๆ</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ThaiDateInput
            label="วันเริ่มต้นรอบ"
            value={startDate}
            onChange={setStartDate}
            calendarMode={calendarMode}
            required
          />
          <ThaiDateInput
            label="คาดว่าเก็บเกี่ยว (ไม่บังคับ)"
            value={expectedEndDate}
            onChange={setExpectedEndDate}
            calendarMode={calendarMode}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">เป้าผลผลิต (กก.)</label>
            <input
              type="number"
              min={0}
              value={targetYieldKg}
              onChange={(e) => setTargetYieldKg(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">เป้าขาย (บาท/กก.)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={targetPricePerKg}
              onChange={(e) => setTargetPricePerKg(e.target.value)}
              className="input-sunlit"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">สถานะรอบ</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CycleStatus)}
              className="input-sunlit"
            >
              <option value="planning">กำลังวางแผน</option>
              <option value="active">กำลังดำเนินการ</option>
              <option value="harvesting">กำลังเก็บเกี่ยว/ขาย</option>
              <option value="closed">ปิดรอบแล้ว</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={isEstablishmentPhase}
            onChange={(e) => setIsEstablishmentPhase(e.target.checked)}
            className="h-5 w-5 accent-[var(--accent)]"
          />
          <span>ช่วงปลูกสร้าง / ไม้เล็กยังไม่ให้ผล (สะสมทุนลงทุนระยะยาว)</span>
        </label>

        <div className="rounded-xl border border-[var(--border-hairline)] p-3.5">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={shareEnabled}
              onChange={(e) => setShareEnabled(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent)]"
            />
            <span>มีแบ่งผลผลิตกับเจ้าของที่ดิน / หุ้นส่วน</span>
          </label>
          {shareEnabled && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">ชื่อเจ้าของที่/หุ้นส่วน</label>
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="เช่น ป้าสมจิตร"
                  className="input-sunlit"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">ส่วนแบ่งเจ้าของที่ (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={landownerPercent}
                  onChange={(e) => setLandownerPercent(e.target.value)}
                  className="input-sunlit"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">ฐานคำนวณส่วนแบ่ง</label>
                <select
                  value={shareBasis}
                  onChange={(e) => setShareBasis(e.target.value as "gross_revenue" | "net_after_direct_cost")}
                  className="input-sunlit"
                >
                  <option value="gross_revenue">จากยอดขายรวม</option>
                  <option value="net_after_direct_cost">จากกำไรหลังหักทุนตรง</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]"
          >
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]">
            {editingCycle ? "บันทึกการแก้ไข" : "สร้างรอบปลูก"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
