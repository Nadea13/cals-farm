"use client";

import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { createMeta, touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { EnterpriseType, LandOwnership, Plot } from "@/db/types";
import type { GeoPoint } from "@/domain/geoArea";
import { Modal } from "@/components/ui/Modal";
import { ThaiAreaInput } from "@/components/ui/ThaiAreaInput";
import { MapAreaMeasureModal } from "./MapAreaMeasureModal";

interface PlotFormModalProps {
  open: boolean;
  onClose: () => void;
  editingPlot?: Plot | null;
}

export function PlotFormModal({ open, onClose, editingPlot }: PlotFormModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [name, setName] = useState("");
  const [enterpriseType, setEnterpriseType] = useState<EnterpriseType>("annual_crop");
  const [areaSqWah, setAreaSqWah] = useState(400);
  const [boundaryPoints, setBoundaryPoints] = useState<GeoPoint[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [ownership, setOwnership] = useState<LandOwnership>("owned");
  const [annualRentBaht, setAnnualRentBaht] = useState("");
  const [soilType, setSoilType] = useState("");
  const [waterSource, setWaterSource] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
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
      setSoilType("");
      setWaterSource("");
      setNotes("");
      setIsActive(true);
    }
  }, [open, editingPlot]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || areaSqWah <= 0) return;

    const payload: Plot = editingPlot
      ? touchMeta({
          ...editingPlot,
          name: name.trim(),
          enterpriseType,
          areaSqWah,
          boundaryPoints: boundaryPoints.length >= 3 ? boundaryPoints : undefined,
          ownership,
          annualRentBaht: ownership === "rented" ? Number(annualRentBaht) || 0 : undefined,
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
            <select
              value={enterpriseType}
              onChange={(e) => setEnterpriseType(e.target.value as EnterpriseType)}
              className="input-sunlit"
            >
              <option value="annual_crop">นาข้าว / พืชไร่ / ผักตามรอบ</option>
              <option value="perennial">ไม้ผล / ยางพารา / ปาล์ม (ไม้ยืนต้น)</option>
              <option value="mixed">เกษตรผสมผสาน</option>
              <option value="livestock">ปศุสัตว์ (โครงสร้างรองรับ)</option>
              <option value="aquaculture">ประมง (โครงสร้างรองรับ)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">สิทธิการถือครองที่ดิน</label>
            <select
              value={ownership}
              onChange={(e) => setOwnership(e.target.value as LandOwnership)}
              className="input-sunlit"
            >
              <option value="owned">ที่ดินของตนเอง</option>
              <option value="rented">เช่าที่ดินทำกิน</option>
              <option value="shared_profit">ทำแบ่งผลผลิตกับเจ้าของที่</option>
            </select>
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

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]"
          >
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]">
            {editingPlot ? "บันทึกการแก้ไข" : "เพิ่มแปลงใหม่"}
          </button>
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
