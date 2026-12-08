"use client";

import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { createMeta, isNotDeleted, softDeleteMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import type { MarketPriceLog } from "@/db/types";
import { formatBaht } from "@/domain/money";
import {
  DEFAULT_THAI_CROP_BENCHMARKS,
  EXTERNAL_PRICE_LINKS,
  type ThaiCropBenchmark,
} from "@/domain/thaiCropBenchmarks";
import { formatThaiDate, getTodayIso } from "@/domain/thaiDate";

export function LocalPriceTracker() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const prices = useSafeLiveQuery(
    async () => (await db.marketPriceLogs.toArray()).filter(isNotDeleted),
    [],
    []
  );

  const [cropName, setCropName] = useState("");
  const [grade, setGrade] = useState("มาตรฐาน");
  const [sourceName, setSourceName] = useState("");
  const [pricePerKg, setPricePerKg] = useState("");
  const [benchmarks, setBenchmarks] = useState<ThaiCropBenchmark[]>(DEFAULT_THAI_CROP_BENCHMARKS);

  const handleAddPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(pricePerKg);
    if (!cropName.trim() || !sourceName.trim() || !Number.isFinite(p) || p <= 0) return;

    const record: MarketPriceLog = {
      ...createMeta(),
      cropName: cropName.trim(),
      grade: grade.trim() || "มาตรฐาน",
      sourceName: sourceName.trim(),
      pricePerKg: Math.round(p * 100) / 100,
      recordedDate: getTodayIso(),
    };
    await db.marketPriceLogs.put(record);
    setCropName("");
    setSourceName("");
    setPricePerKg("");
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="surface-card space-y-4 p-4 sm:space-y-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">ราคาล้ง / โรงสีใกล้บ้าน (บันทึกเอง)</h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            จดราคารับซื้อที่สอบถามจากล้งหรือโรงสีใกล้บ้านไว้เปรียบเทียบก่อนตัดสินใจตัดขาย
          </p>
        </div>

        <form onSubmit={handleAddPrice} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            placeholder="ชื่อพืช (เช่น ข้าวหอมมะลิ)"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="input-sunlit"
          />
          <input
            type="text"
            placeholder="เกรด/ความชื้น"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="input-sunlit"
          />
          <input
            type="text"
            required
            placeholder="ชื่อล้ง/โรงสี"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            className="input-sunlit"
          />
          <input
            type="number"
            required
            min={0.01}
            step="0.01"
            placeholder="ราคา (บ./กก.)"
            value={pricePerKg}
            onChange={(e) => setPricePerKg(e.target.value)}
            className="input-sunlit font-bold"
          />
          <button type="submit" className="btn-field bg-[var(--accent)] text-[var(--accent-fg)]">
            <Plus className="h-4 w-4" />
            <span>บันทึกราคา</span>
          </button>
        </form>

        {(prices ?? []).length > 0 && (
          <div className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            {[...(prices ?? [])]
              .sort((a, b) => b.recordedDate.localeCompare(a.recordedDate))
              .map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {item.cropName}{" "}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">({item.grade})</span>
                    </div>
                    <div className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                      {item.sourceName} • อัปเดต {formatThaiDate(item.recordedDate, profile?.calendarMode ?? "BE")}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-base font-semibold text-[var(--accent)]">
                      {formatBaht(item.pricePerKg, true)} บ./กก.
                    </span>
                    <button
                      type="button"
                      aria-label="ลบราคาตลาด"
                      onClick={() => db.marketPriceLogs.put(softDeleteMeta(item))}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--semantic-negative)] hover:bg-[var(--semantic-negative-soft)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {EXTERNAL_PRICE_LINKS.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--accent-soft)] p-3.5 text-xs transition-colors hover:bg-[var(--bg-raised)] sm:p-4"
            >
              <div>
                <div className="font-semibold text-[var(--accent)]">{link.name}</div>
                <div className="mt-0.5 text-[var(--text-secondary)]">{link.description}</div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            </a>
          ))}
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-4 sm:px-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            ฐานข้อมูลเกณฑ์มาตรฐานพืชไทย (ปรับแก้ตัวเลขได้)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-raised)] text-xs font-bold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2.5">พืช</th>
                <th className="px-3 py-2.5">อายุเก็บเกี่ยว</th>
                <th className="px-3 py-2.5 text-right">ผลผลิตเฉลี่ย (กก./ไร่)</th>
                <th className="px-3 py-2.5 text-right">ต้นทุนมาตรฐาน (บ./ไร่)</th>
                <th className="px-4 py-2.5 text-right">ราคาอ้างอิง (บ./กก.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {benchmarks.map((b, idx) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-bold">{b.cropName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{b.notes}</div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{b.durationLabel}</td>
                  <td className="px-3 py-2.5 text-right">
                    <input
                      type="number"
                      value={b.avgYieldKgPerRai}
                      onChange={(e) => {
                        const next = [...benchmarks];
                        next[idx] = { ...b, avgYieldKgPerRai: Number(e.target.value) || 0 };
                        setBenchmarks(next);
                      }}
                      className="w-24 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-right font-semibold"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <input
                      type="number"
                      value={b.avgCostPerRai}
                      onChange={(e) => {
                        const next = [...benchmarks];
                        next[idx] = { ...b, avgCostPerRai: Number(e.target.value) || 0 };
                        setBenchmarks(next);
                      }}
                      className="w-24 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-right font-semibold"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <input
                      type="number"
                      step="0.1"
                      value={b.referencePricePerKg}
                      onChange={(e) => {
                        const next = [...benchmarks];
                        next[idx] = { ...b, referencePricePerKg: Number(e.target.value) || 0 };
                        setBenchmarks(next);
                      }}
                      className="w-20 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-right font-bold text-[var(--accent)]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
