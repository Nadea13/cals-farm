"use client";

import { ExternalLink, Plus, RotateCcw, Store, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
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

const BENCHMARKS_STORAGE_KEY = "cals-farm-crop-benchmarks";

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

  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(BENCHMARKS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length === DEFAULT_THAI_CROP_BENCHMARKS.length &&
        parsed.every(
          (item) =>
            item &&
            typeof item === "object" &&
            typeof (item as ThaiCropBenchmark).id === "string" &&
            Number.isFinite((item as ThaiCropBenchmark).avgYieldKgPerRai) &&
            Number.isFinite((item as ThaiCropBenchmark).avgCostPerRai) &&
            Number.isFinite((item as ThaiCropBenchmark).referencePricePerKg)
        )
      ) {
        setBenchmarks(parsed as ThaiCropBenchmark[]);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const updateBenchmark = (
    idx: number,
    patch: Partial<Pick<ThaiCropBenchmark, "avgYieldKgPerRai" | "avgCostPerRai" | "referencePricePerKg">>
  ) => {
    setBenchmarks((prev) => {
      const next = [...prev];
      const current = next[idx];
      if (!current) return prev;
      next[idx] = { ...current, ...patch };
      try {
        localStorage.setItem(BENCHMARKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleResetBenchmarks = () => {
    setBenchmarks(DEFAULT_THAI_CROP_BENCHMARKS);
    try {
      localStorage.removeItem(BENCHMARKS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const isBenchmarksCustomized = benchmarks.some((b, idx) => {
    const def = DEFAULT_THAI_CROP_BENCHMARKS[idx];
    return (
      !def ||
      b.avgYieldKgPerRai !== def.avgYieldKgPerRai ||
      b.avgCostPerRai !== def.avgCostPerRai ||
      b.referencePricePerKg !== def.referencePricePerKg
    );
  });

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

  const sortedPrices = [...(prices ?? [])].sort((a, b) =>
    b.recordedDate.localeCompare(a.recordedDate)
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="surface-card space-y-4 p-4 sm:space-y-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            ราคาล้ง / โรงสีใกล้บ้าน
          </h2>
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
            className="input-sunlit font-mono-num font-semibold"
          />
          <button type="submit" className="btn-field btn-primary">
            <Plus aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            <span>บันทึกราคา</span>
          </button>
        </form>

        {sortedPrices.length > 0 ? (
          <div className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            {sortedPrices.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
              >
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {item.cropName}{" "}
                    <span className="text-xs font-normal text-[var(--text-secondary)]">
                      ({item.grade})
                    </span>
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                    {item.sourceName} • อัปเดต{" "}
                    {formatThaiDate(item.recordedDate, profile?.calendarMode ?? "BE")}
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
                    <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/45 p-6 text-center sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)]">
              <Store aria-hidden="true" strokeWidth={1.5} className="h-5 w-5" />
            </div>
            <div className="max-w-md space-y-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                ยังไม่มีราคาล้งหรือโรงสีที่บันทึกไว้
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                กรอกชื่อพืช ชื่อล้ง และราคารับซื้อด้านบน เพื่อเก็บไว้เปรียบเทียบก่อนตัดสินใจขาย
              </p>
            </div>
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
              <ExternalLink aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            </a>
          ))}
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ฐานข้อมูลเกณฑ์มาตรฐานพืชไทย
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              แก้ไขตัวเลขผลผลิต ต้นทุน หรือราคาอ้างอิงให้ตรงกับพื้นที่ของคุณได้ทันที (บันทึกอัตโนมัติในเครื่อง)
            </p>
          </div>
          {isBenchmarksCustomized && (
            <button
              type="button"
              onClick={handleResetBenchmarks}
              className="btn-field btn-secondary h-9 min-h-0 px-3 text-xs"
            >
              <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
              <span>รีเซ็ตค่าเริ่มต้น</span>
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-raised)] text-xs font-bold text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2.5 sm:px-6">พืช</th>
                <th className="px-3 py-2.5">อายุเก็บเกี่ยว</th>
                <th className="px-3 py-2.5 text-right">ผลผลิตเฉลี่ย (กก./ไร่)</th>
                <th className="px-3 py-2.5 text-right">ต้นทุนมาตรฐาน (บ./ไร่)</th>
                <th className="px-4 py-2.5 text-right sm:px-6">ราคาอ้างอิง (บ./กก.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {benchmarks.map((b, idx) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 sm:px-6">
                    <div className="font-semibold text-[var(--text-primary)]">{b.cropName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{b.notes}</div>
                  </td>
                  <td className="px-3 py-3 text-xs text-[var(--text-secondary)]">{b.durationLabel}</td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      aria-label={`ผลผลิตเฉลี่ย ${b.cropName}`}
                      value={b.avgYieldKgPerRai}
                      onChange={(e) =>
                        updateBenchmark(idx, { avgYieldKgPerRai: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num w-24 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 text-right font-semibold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      aria-label={`ต้นทุนมาตรฐาน ${b.cropName}`}
                      value={b.avgCostPerRai}
                      onChange={(e) =>
                        updateBenchmark(idx, { avgCostPerRai: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num w-24 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 text-right font-semibold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </td>
                  <td className="px-4 py-3 text-right sm:px-6">
                    <input
                      type="number"
                      step="0.1"
                      aria-label={`ราคาอ้างอิง ${b.cropName}`}
                      value={b.referencePricePerKg}
                      onChange={(e) =>
                        updateBenchmark(idx, { referencePricePerKg: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 py-1.5 text-right font-semibold text-[var(--accent)] focus:border-[var(--accent)] focus:outline-none"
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
