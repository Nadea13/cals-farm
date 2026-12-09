"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";
import { createMeta, touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { CropCategory, Cycle, CycleKind, CycleStatus, Plot } from "@/db/types";
import { getTodayIso } from "@/domain/thaiDate";

interface CycleFormModalProps {
  open: boolean;
  onClose: () => void;
  plotId: string;
  plot?: Plot;
  editingCycle?: Cycle | null;
  calendarMode?: "BE" | "CE";
}

const CYCLE_KIND_OPTIONS: { value: CycleKind; label: string }[] = [
  { value: "crop_cycle", label: "รอบปลูก (พืชล้มลุก/นา/ไร่/ผัก)" },
  { value: "perennial_season", label: "รุ่นเก็บเกี่ยว/รายปี (ไม้ผล/ยาง/ปาล์ม)" },
];

const CROP_CATEGORY_OPTIONS: { value: CropCategory; label: string }[] = [
  { value: "rice", label: "นาข้าว" },
  { value: "field_crop", label: "พืชไร่ (มัน/อ้อย/ข้าวโพด)" },
  { value: "orchard", label: "สวนผลไม้ (ทุเรียน/ลำไย/มะม่วง)" },
  { value: "rubber_palm", label: "ยางพารา / ปาล์มน้ำมัน" },
  { value: "vegetable", label: "ผักสวนครัว/โรงเรือน" },
  { value: "other", label: "อื่นๆ" },
];

const STATUS_OPTIONS: { value: CycleStatus; label: string }[] = [
  { value: "planning", label: "กำลังวางแผน" },
  { value: "active", label: "กำลังดำเนินการ" },
  { value: "harvesting", label: "กำลังเก็บเกี่ยว/ขาย" },
  { value: "closed", label: "ปิดรอบแล้ว" },
];

const SHARE_WITH_OPTIONS = [
  { value: "landowner", label: "เจ้าของที่ดิน" },
  { value: "worker", label: "ลูกจ้าง" },
];

const SHARE_BASIS_OPTIONS = [
  { value: "gross_revenue", label: "จากยอดขายรวม" },
  { value: "net_after_direct_cost", label: "จากกำไรหลังหักทุนตรง" },
];

export function CycleFormModal({
  open,
  onClose,
  plotId,
  plot,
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
  const [shareWith, setShareWith] = useState<"landowner" | "worker">("landowner");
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
      setShareWith(
        editingCycle.profitShareRule?.shareWith ??
          (plot?.ownership === "shared_worker" ? "worker" : "landowner")
      );
      setLandownerPercent(
        String(
          editingCycle.profitShareRule?.landownerPercent ??
            plot?.sharePercent ??
            (plot?.ownership === "shared_worker" ? 40 : 30)
        )
      );
      setShareBasis(editingCycle.profitShareRule?.shareBasis ?? "gross_revenue");
      setPartnerName(editingCycle.profitShareRule?.partnerName ?? "");
      setNotes(editingCycle.notes ?? "");
    } else {
      const plotHasShare =
        plot?.ownership === "shared_profit" || plot?.ownership === "shared_worker";
      const defaultShareWith = plot?.ownership === "shared_worker" ? "worker" : "landowner";
      const defaultPct =
        plot?.sharePercent !== undefined
          ? plot.sharePercent
          : plot?.ownership === "shared_worker"
          ? 40
          : 30;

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
      setShareEnabled(Boolean(plotHasShare));
      setShareWith(defaultShareWith);
      setLandownerPercent(String(defaultPct));
      setShareBasis("gross_revenue");
      setPartnerName("");
      setNotes("");
    }
  }, [open, editingCycle, plot]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !cropName.trim()) return;

    const ownerPct = Math.min(100, Math.max(0, Number(landownerPercent) || 0));
    const profitShareRule = shareEnabled
      ? {
          enabled: true,
          landownerPercent: ownerPct,
          farmerPercent: Math.round((100 - ownerPct) * 100) / 100,
          shareBasis,
          shareWith,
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
            <SelectDropdown
              ariaLabel="รูปแบบการผลิต"
              value={cycleKind}
              onChange={(val) => setCycleKind(val as CycleKind)}
              options={CYCLE_KIND_OPTIONS}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">กลุ่มพืช</label>
            <SelectDropdown
              ariaLabel="กลุ่มพืช"
              value={cropCategory}
              onChange={(val) => setCropCategory(val as CropCategory)}
              options={CROP_CATEGORY_OPTIONS}
            />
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
            <SelectDropdown
              ariaLabel="สถานะรอบ"
              value={status}
              onChange={(val) => setStatus(val as CycleStatus)}
              options={STATUS_OPTIONS}
            />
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
            <span>มีแบ่งผลผลิตกับเจ้าของที่ดิน / ลูกจ้าง</span>
          </label>
          {shareEnabled && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">ผู้รับส่วนแบ่ง</label>
                <SelectDropdown
                  ariaLabel="ผู้รับส่วนแบ่ง"
                  value={shareWith}
                  onChange={(val) => setShareWith(val as "landowner" | "worker")}
                  options={SHARE_WITH_OPTIONS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {shareWith === "worker" ? "ชื่อลูกจ้าง/หัวหน้าทีม" : "ชื่อเจ้าของที่/หุ้นส่วน"}
                </label>
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder={shareWith === "worker" ? "เช่น พี่สมชาย (คนกรีด)" : "เช่น ป้าสมจิตร"}
                  className="input-sunlit"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {shareWith === "worker" ? "ส่วนแบ่งลูกจ้าง (%)" : "ส่วนแบ่งเจ้าของที่ (%)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={landownerPercent}
                  onChange={(e) => setLandownerPercent(e.target.value)}
                  className="input-sunlit font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">ฐานคำนวณส่วนแบ่ง</label>
                <SelectDropdown
                  ariaLabel="ฐานคำนวณส่วนแบ่ง"
                  value={shareBasis}
                  onChange={(val) => setShareBasis(val as "gross_revenue" | "net_after_direct_cost")}
                  options={SHARE_BASIS_OPTIONS}
                />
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
          <button
            type="submit"
            className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            {editingCycle ? "บันทึกการแก้ไข" : "สร้างรอบปลูก"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
