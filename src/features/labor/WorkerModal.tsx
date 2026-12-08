"use client";

import { useEffect, useState } from "react";
import { createMeta, touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { WageType, Worker } from "@/db/types";
import { Modal } from "@/components/ui/Modal";

interface WorkerModalProps {
  open: boolean;
  onClose: () => void;
  editingWorker?: Worker | null;
}

export function WorkerModal({ open, onClose, editingWorker }: WorkerModalProps) {
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phone, setPhone] = useState("");
  const [defaultWageType, setDefaultWageType] = useState<WageType>("daily");
  const [defaultRate, setDefaultRate] = useState("400");

  useEffect(() => {
    if (!open) return;
    if (editingWorker) {
      setName(editingWorker.name);
      setNickname(editingWorker.nickname ?? "");
      setPhone(editingWorker.phone ?? "");
      setDefaultWageType(editingWorker.defaultWageType);
      setDefaultRate(String(editingWorker.defaultRate));
    } else {
      setName("");
      setNickname("");
      setPhone("");
      setDefaultWageType("daily");
      setDefaultRate("400");
    }
  }, [open, editingWorker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const record: Worker = editingWorker
      ? touchMeta({
          ...editingWorker,
          name: name.trim(),
          nickname: nickname.trim() || undefined,
          phone: phone.trim() || undefined,
          defaultWageType,
          defaultRate: Math.max(0, Number(defaultRate) || 0),
        })
      : {
          ...createMeta(),
          name: name.trim(),
          nickname: nickname.trim() || undefined,
          phone: phone.trim() || undefined,
          defaultWageType,
          defaultRate: Math.max(0, Number(defaultRate) || 0),
          currentAdvanceBalance: 0,
          isActive: true,
        };
    await db.workers.put(record);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editingWorker ? "แก้ไขข้อมูลคนงาน" : "เพิ่มรายชื่อคนงาน / ผู้รับเหมา"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อ-นามสกุล *</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="input-sunlit" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">ชื่อเล่น</label>
            <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} className="input-sunlit" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">เบอร์โทร</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-sunlit" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">วิธีคิดค่าแรงหลัก</label>
            <select value={defaultWageType} onChange={(e) => setDefaultWageType(e.target.value as WageType)} className="input-sunlit">
              <option value="daily">รายวัน</option>
              <option value="contract_rai">เหมาต่อไร่</option>
              <option value="contract_piece">เหมาต่อชิ้น/กระสอบ</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">อัตราค่าแรง (บาท)</label>
            <input type="number" min={0} value={defaultRate} onChange={(e) => setDefaultRate(e.target.value)} className="input-sunlit font-bold" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-field border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            ยกเลิก
          </button>
          <button type="submit" className="btn-field bg-[var(--accent)] px-6 text-[var(--accent-fg)]">
            บันทึก
          </button>
        </div>
      </form>
    </Modal>
  );
}
