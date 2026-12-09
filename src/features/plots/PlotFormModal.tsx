"use client";

import { MapPin, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ThaiAreaInput } from "@/components/ui/ThaiAreaInput";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { createMeta, softDeleteMeta, touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { EnterpriseType, LandOwnership, Plot } from "@/db/types";
import type { GeoPoint } from "@/domain/geoArea";
import { MapAreaMeasureModal } from "./MapAreaMeasureModal";

interface PlotFormModalProps {
  open: boolean;
  onClose: () => void;
  editingPlot?: Plot | null;
  onDeleted?: () => void;
}

const ENTERPRISE_OPTIONS: { value: EnterpriseType; label: string }[] = [
  { value: "annual_crop", label: "นาข้าว / พืชไร่ / ผักตามรอบ" },
  { value: "perennial", label: "ไม้ผล / ยางพารา / ปาล์ม (ไม้ยืนต้น)" },
  { value: "mixed", label: "เกษตรผสมผสาน" },
  { value: "livestock", label: "ปศุสัตว์ (โครงสร้างรองรับ)" },
  { value: "aquaculture", label: "ประมง (โครงสร้างรองรับ)" },
];

const OWNERSHIP_OPTIONS: { value: LandOwnership; label: string }[] = [
  { value: "owned", label: "ที่ดินของตนเอง" },
  { value: "rented", label: "เช่าที่ดินทำกิน" },
  { value: "shared_profit", label: "ทำแบ่งผลผลิตกับเจ้าของที่" },
  { value: "shared_worker", label: "ทำแบ่งผลผลิตกับลูกจ้าง" },
];

export function PlotFormModal({ open, onClose, editingPlot, onDeleted }: PlotFormModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [name, setName] = useState("");
  const [enterpriseType, setEnterpriseType] = useState<EnterpriseType>("annual_crop");
  const [areaSqWah, setAreaSqWah] = useState(400);
  const [boundaryPoints, setBoundaryPoints] = useState<GeoPoint[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [ownership, setOwnership] = useState<LandOwnership>("owned");
  const [annualRentBaht, setAnnualRentBaht] = useState("");
  const [sharePercent, setSharePercent] = useState("30");
  const [soilType, setSoilType] = useState("");
  const [waterSource, setWaterSource] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    if (!open) {
      setMapOpen(false);
      return;
    }
    if (editingPlot) {
      setName(editingPlot.name);
      setEnterpriseType(editingPlot.enterpriseType);
      setAreaSqWah(editingPlot.areaSqWah);
      setBoundaryPoints(editingPlot.boundaryPoints ?? []);
      setOwnership(editingPlot.ownership);
      setAnnualRentBaht(editingPlot.annualRentBaht ? String(editingPlot.annualRentBaht) : "");
      setSharePercent(
        editingPlot.sharePercent !== undefined
          ? String(editingPlot.sharePercent)
          : editingPlot.ownership === "shared_worker"
          ? "40"
          : "30"
      );
      setSoilType(editingPlot.soilType ?? "");
      setWaterSource(editingPlot.waterSource ?? "");
      setNotes(editingPlot.notes ?? "");
      setIsActive(editingPlot.isActive);
    } else {
      setName("");
      setEnterpriseType("annual_crop");
      setAreaSqWah(400);
      setBoundaryPoints([]);
      setOwnership("owned");
      setAnnualRentBaht("");
      setSharePercent("30");
      setSoilType("");
      setWaterSource("");
      setNotes("");
      setIsActive(true);
    }
  }, [open, editingPlot]);

  const handleOwnershipChange = (nextVal: LandOwnership) => {
    setOwnership(nextVal);
    if (nextVal === "shared_worker" && ownership !== "shared_worker" && (!editingPlot || editingPlot.sharePercent === undefined)) {
      setSharePercent("40");
    } else if (nextVal === "shared_profit" && ownership !== "shared_profit" && (!editingPlot || editingPlot.sharePercent === undefined)) {
      setSharePercent("30");
    }
  };

  const isSharedOwnership = ownership === "shared_profit" || ownership === "shared_worker";
  const clampedSharePct = Math.min(100, Math.max(0, Number(sharePercent) || 0));
  const farmerKeepPct = Math.round((100 - clampedSharePct) * 10) / 10;

  const handleDelete = async () => {
    if (!editingPlot) return;
    await db.plots.put(softDeleteMeta(editingPlot));
    setConfirmDelete(false);
    onClose();
    onDeleted?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || areaSqWah <= 0) return;

    const cleanSharePercent = isSharedOwnership ? clampedSharePct : undefined;

    const payload: Plot = editingPlot
      ? touchMeta({
          ...editingPlot,
          name: name.trim(),
          enterpriseType,
          areaSqWah,
          boundaryPoints: boundaryPoints.length >= 3 ? boundaryPoints : undefined,
          ownership,
          annualRentBaht: ownership === "rented" ? Number(annualRentBaht) || 0 : undefined,
          sharePercent: cleanSharePercent,
          soilType: soilType.trim() || undefined,
          waterSource: waterSource.trim() || undefined,
          notes: notes.trim() || undefined,
          isActive,
        })
      : {
          ...createMeta(),
          name: name.trim(),
          enterpriseType,
          areaSqWah,
          boundaryPoints: boundaryPoints.length >= 3 ? boundaryPoints : undefined,
          ownership,
          annualRentBaht: ownership === "rented" ? Number(annualRentBaht) || 0 : undefined,
          sharePercent: cleanSharePercent,
          soilType: soilType.trim() || undefined,
          waterSource: waterSource.trim() || undefined,
          notes: notes.trim() || undefined,
          isActive,
        };

    await db.plots.put(payload);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editingPlot ? "แก้ไขข้อมูลแปลง" : "เพิ่มแปลงเพาะปลูกใหม่"}
        subtitle="ระบุชื่อแปลงและขนาดพื้นที่เป็น ไร่ - งาน - ตร.ว."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อแปลง *</label>
            <input
              type="text"
              required
              placeholder="เช่น แปลงนาหลังบ้าน, สวนทุเรียนโซนบน"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-sunlit"
            />
          </div>

          <ThaiAreaInput
            valueSqWah={areaSqWah}
            onChangeSqWah={setAreaSqWah}
            headerAction={
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="btn-field btn-secondary h-8 min-h-0 px-3 text-xs"
              >
                <MapPin aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {boundaryPoints.length >= 3
                    ? `แก้ไขขอบเขต (${boundaryPoints.length} จุด)`
                    : "วัดจากแผนที่"}
                </span>
              </button>
            }
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">ประเภทแปลงเกษตร</label>
              <SelectDropdown
                ariaLabel="ประเภทแปลงเกษตร"
                value={enterpriseType}
                onChange={(val) => setEnterpriseType(val as EnterpriseType)}
                options={ENTERPRISE_OPTIONS}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">สิทธิการถือครองที่ดิน</label>
              <SelectDropdown
                ariaLabel="สิทธิการถือครองที่ดิน"
                value={ownership}
                onChange={(val) => handleOwnershipChange(val as LandOwnership)}
                options={OWNERSHIP_OPTIONS}
              />
            </div>
          </div>

          {ownership === "rented" && (
            <div>
              <label className="mb-1 block text-sm font-semibold">ค่าเช่าที่ดินต่อปี (บาท)</label>
              <input
                type="number"
                min={0}
                value={annualRentBaht}
                onChange={(e) => setAnnualRentBaht(e.target.value)}
                className="input-sunlit"
                placeholder="เช่น 10000"
              />
            </div>
          )}

          {isSharedOwnership && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                <div>
                  <label className="mb-1 block text-sm font-semibold">
                    {ownership === "shared_worker"
                      ? "ส่วนแบ่งให้ลูกจ้าง (%)"
                      : "ส่วนแบ่งให้เจ้าของที่ (%)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={sharePercent}
                    onChange={(e) => setSharePercent(e.target.value)}
                    className="input-sunlit font-mono-num"
                    placeholder={ownership === "shared_worker" ? "เช่น 40" : "เช่น 30"}
                  />
                </div>
                <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-2.5 text-xs">
                  <div className="font-mono-num font-semibold text-[var(--accent)]">
                    {ownership === "shared_worker" ? "ลูกจ้างได้" : "เจ้าของที่ได้"} {clampedSharePct}% · ฟาร์มรับ {farmerKeepPct}%
                  </div>
                  <div className="mt-0.5 text-[var(--text-secondary)]">
                    ระบบจะหักสัดส่วนนี้อัตโนมัติเมื่อบันทึกรายรับและคำนวณจุดคุ้มทุน
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">ลักษณะดิน (ไม่บังคับ)</label>
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                placeholder="เช่น ดินร่วนปนทราย, ดินเหนียว"
                className="input-sunlit"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">แหล่งน้ำ (ไม่บังคับ)</label>
              <input
                type="text"
                value={waterSource}
                onChange={(e) => setWaterSource(e.target.value)}
                placeholder="เช่น คลองชลประทาน, บ่อบาดาล"
                className="input-sunlit"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">หมายเหตุ</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-sunlit min-h-[76px] py-2"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent)]"
            />
            <span>แปลงยังใช้งานอยู่ (ร่วมปันส่วนค่าใช้จ่ายส่วนกลาง)</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editingPlot && (
              confirmDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[var(--semantic-negative)]">
                    ยืนยันลบแปลงนี้?
                  </span>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="btn-field btn-danger"
                  >
                    ยืนยันลบ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="btn-field btn-secondary"
                  >
                    ไม่ลบ
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn-field btn-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>ลบแปลง</span>
                </button>
              )
            )}
            <div className="ml-auto flex gap-2">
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
                {editingPlot ? "บันทึกการแก้ไข" : "เพิ่มแปลงใหม่"}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <MapAreaMeasureModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        initialPoints={boundaryPoints}
        defaultCenter={
          profile?.latitude && profile?.longitude
            ? { lat: profile.latitude, lng: profile.longitude }
            : undefined
        }
        onApply={({ areaSqWah: measuredSqWah, points }) => {
          setAreaSqWah(measuredSqWah);
          setBoundaryPoints(points);
          setMapOpen(false);
        }}
      />
    </>
  );
}
