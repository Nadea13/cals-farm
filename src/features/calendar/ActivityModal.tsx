"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { createMeta, isNotDeleted, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { Activity, ActivityType } from "@/db/types";
import { generateActivitiesFromTemplate, THAI_CROP_TEMPLATES } from "@/domain/cropTemplates";
import { getTodayIso } from "@/domain/thaiDate";
import { Modal } from "@/components/ui/Modal";
import { ThaiDateInput } from "@/components/ui/ThaiDateInput";

interface ActivityModalProps {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
}

export function ActivityModal({ open, onClose, defaultDate }: ActivityModalProps) {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plots = useSafeLiveQuery(
    async () => (await db.plots.toArray()).filter((p) => isNotDeleted(p) && p.isActive),
    [],
    []
  );
  const cycles = useSafeLiveQuery(
    async () => (await db.cycles.toArray()).filter((c) => isNotDeleted(c) && c.status !== "closed"),
    [],
    []
  );
  const inventoryItems = useSafeLiveQuery(
    async () => (await db.inventoryItems.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [tab, setTab] = useState<"single" | "template">("single");
  const [plotId, setPlotId] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [title, setTitle] = useState("");
  const [activityType, setActivityType] = useState<ActivityType>("fertilizing");
  const [plannedDate, setPlannedDate] = useState(defaultDate || getTodayIso());
  const [linkedInventoryItemId, setLinkedInventoryItemId] = useState("");
  const [linkedQtyUsed, setLinkedQtyUsed] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [templateId, setTemplateId] = useState(THAI_CROP_TEMPLATES[0].id);

  useEffect(() => {
    if (!open) return;
    setTab("single");
    const fp = (plots ?? [])[0];
    setPlotId(fp?.id ?? "");
    const fc = (cycles ?? []).find((c) => c.plotId === fp?.id);
    setCycleId(fc?.id ?? "");
    setPlannedDate(defaultDate || getTodayIso());
    setTitle("");
    setLinkedInventoryItemId("");
    setLinkedQtyUsed("");
    setEstimatedCost("");
  }, [open, defaultDate, plots, cycles]);

  const availableCycles = (cycles ?? []).filter((c) => c.plotId === plotId);

  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plotId || !cycleId || !title.trim()) return;

    const act: Activity = {
      ...createMeta(),
      plotId,
      cycleId,
      title: title.trim(),
      activityType,
      plannedDate,
      status: "planned",
      linkedInventoryItemId: linkedInventoryItemId || null,
      linkedQtyUsed: linkedInventoryItemId ? Number(linkedQtyUsed) || 0 : null,
      estimatedCost: estimatedCost ? Number(estimatedCost) || 0 : undefined,
      attachmentIds: [],
    };
    await db.activities.put(act);
    onClose();
  };

  const handleGenerateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plotId || !cycleId) return;
    const steps = generateActivitiesFromTemplate(templateId, plannedDate);
    const records: Activity[] = steps.map((s) => ({
      ...createMeta(),
      plotId,
      cycleId,
      title: s.title,
      activityType: s.activityType,
      plannedDate: s.plannedDate,
      status: "planned",
      attachmentIds: [],
      notes: s.notes,
    }));
    await db.activities.bulkPut(records);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="วางแผนกิจกรรมในแปลง"
      subtitle="สร้างทีละงาน หรือสร้างแผนทั้งรอบปลูกจากเทมเพลตพืชไทยอัตโนมัติ"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab("single")}
            className={`btn-field border text-sm ${
              tab === "single" ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            เพิ่ม 1 กิจกรรม
          </button>
          <button
            type="button"
            onClick={() => setTab("template")}
            className={`btn-field border text-sm ${
              tab === "template" ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border-hairline)] bg-[var(--bg-card)]"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>เทมเพลตพืชไทยทั้งรอบ</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">แปลง *</label>
            <select
              value={plotId}
              onChange={(e) => {
                setPlotId(e.target.value);
                const fc = (cycles ?? []).find((c) => c.plotId === e.target.value);
                setCycleId(fc?.id ?? "");
              }}
              className="input-sunlit"
            >
              {(plots ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">รอบปลูก *</label>
            <select value={cycleId} onChange={(e) => setCycleId(e.target.value)} className="input-sunlit">
              {availableCycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {tab === "single" ? (
          <form onSubmit={handleSubmitSingle} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold">ชื่องาน / กิจกรรม *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ใส่ปุ๋ยแต่งหน้า 46-0-0"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-sunlit"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">ประเภทงาน</label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as ActivityType)}
                  className="input-sunlit"
                >
                  <option value="land_prep">เตรียมดิน/ไถ</option>
                  <option value="planting">ปลูก/หว่าน</option>
                  <option value="fertilizing">ใส่ปุ๋ย</option>
                  <option value="spraying">ฉีดพ่นยา/ฮอร์โมน</option>
                  <option value="watering">ให้น้ำ/ระบายน้ำ</option>
                  <option value="weeding">กำจัดวัชพืช</option>
                  <option value="pruning">ตัดแต่งกิ่ง/โยงกิ่ง</option>
                  <option value="harvesting">เก็บเกี่ยว</option>
                  <option value="inspection">ตรวจแปลง</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ThaiDateInput
                label="วันที่วางแผน"
                value={plannedDate}
                onChange={setPlannedDate}
                calendarMode={profile?.calendarMode ?? "BE"}
              />
              <div>
                <label className="mb-1 block text-sm font-semibold">งบประมาณคาดการณ์ (บ.)</label>
                <input
                  type="number"
                  min={0}
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  className="input-sunlit"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">ผูกเบิกของจากคลัง (เมื่อทำเสร็จ)</label>
                <select
                  value={linkedInventoryItemId}
                  onChange={(e) => setLinkedInventoryItemId(e.target.value)}
                  className="input-sunlit"
                >
                  <option value="">ไม่ผูกสต็อก</option>
                  {(inventoryItems ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.baseUnit})
                    </option>
                  ))}
                </select>
              </div>
              {linkedInventoryItemId && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">ปริมาณที่ใช้</label>
                  <input
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={linkedQtyUsed}
                    onChange={(e) => setLinkedQtyUsed(e.target.value)}
                    className="input-sunlit"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
                ยกเลิก
              </button>
              <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
                บันทึกแผนงาน
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleGenerateTemplate} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold">เลือกเทมเพลตพืชไทย</label>
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="input-sunlit">
                {THAI_CROP_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.steps.length} ขั้นตอน)
                  </option>
                ))}
              </select>
            </div>
            <ThaiDateInput
              label="วันเริ่มเตรียมดิน / เริ่มรอบ (Day 0)"
              value={plannedDate}
              onChange={setPlannedDate}
              calendarMode={profile?.calendarMode ?? "BE"}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
                ยกเลิก
              </button>
              <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
                สร้างตารางงานทั้งรอบทันที
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
