"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useState } from "react";
import { db } from "@/db/schema";
import { DEMO_OPT_IN_STORAGE_KEY, resetToEmptyFarm } from "@/db/seedDemo";
import { Modal } from "./Modal";

interface DemoBannerProps {
  isDemo?: boolean;
}

export function DemoBanner({ isDemo }: DemoBannerProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!isDemo) return null;

  const handleReset = async () => {
    setBusy(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(DEMO_OPT_IN_STORAGE_KEY);
      }
      await resetToEmptyFarm(db);
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="no-print border-b border-[var(--border-hairline)] bg-[var(--bg-raised)] px-4 py-2 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <span className="status-dot bg-[var(--semantic-warning)]" aria-hidden="true" />
            <span>โหมดข้อมูลตัวอย่าง (แก้ไขและทดลองคำนวณได้ตามจริง)</span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="btn-field btn-ghost min-h-[32px] px-3 py-1 text-xs"
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
            <span>ล้างตัวอย่างเริ่มฟาร์มจริง</span>
          </button>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="ล้างข้อมูลตัวอย่างทั้งหมด"
        subtitle="การล้างข้อมูลจะลบแปลง รอบปลูก สต็อก ค่าแรง และบัญชีตัวอย่างทั้งหมดเพื่อให้เริ่มจดฟาร์มจริง"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] p-3 text-sm text-[var(--text-primary)]">
            <AlertTriangle aria-hidden="true" strokeWidth={1.5} className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-warning)]" />
            <p>
              หากต้องการกลับมาดูตัวอย่างอีก สามารถกดโหลดข้อมูลตัวอย่างใหม่ได้ตลอดเวลาในหน้า{" "}
              <strong>ตั้งค่า</strong>
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="btn-field btn-secondary"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleReset}
              className="btn-field btn-danger disabled:opacity-60"
            >
              {busy ? "กำลังล้างข้อมูล..." : "ยืนยัน ล้างเริ่มฟาร์มจริง"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
