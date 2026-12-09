"use client";

import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  MapPin,
  Play,
  Sprout,
  TreeDeciduous,
  Wheat,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { Activity, Cycle, Plot, Transaction } from "@/db/types";
import { formatThaiArea, sqWahToSqMeters } from "@/domain/area";
import { calculateCycleMetrics } from "@/domain/costing";
import type { GeoPoint } from "@/domain/geoArea";
import { formatBaht } from "@/domain/money";
import { DEFAULT_THAI_PROVINCE } from "@/domain/thaiCropBenchmarks";
import { diffDays, formatThaiDate, getTodayIso } from "@/domain/thaiDate";
import { MapAreaMeasureModal } from "@/features/plots/MapAreaMeasureModal";
import { openTutorialTour } from "@/features/tutorial/FirstVisitTutorialModal";
import { FarmSatelliteCanvas } from "./FarmSatelliteCanvas";

interface FarmAerialMapHeroProps {
  farmName?: string;
  province?: string;
  latitude?: number;
  longitude?: number;
  plots: Plot[];
  cycles: Cycle[];
  transactions: Transaction[];
  overheadByPlot: Record<string, number>;
  upcomingActivity?: Activity;
  calendarMode: "BE" | "CE";
}

export function FarmAerialMapHero({
  farmName,
  province,
  latitude,
  longitude,
  plots,
  cycles,
  transactions,
  overheadByPlot,
  upcomingActivity,
  calendarMode,
}: FarmAerialMapHeroProps) {
  const activePlots = plots.filter((p) => p.isActive);
  const activeCycles = cycles.filter((c) => c.status !== "closed");
  const [selectedPlotId, setSelectedPlotId] = useState<string>("");
  const [mapModalOpen, setMapModalOpen] = useState(false);

  useEffect(() => {
    if (
      (!selectedPlotId || !activePlots.some((p) => p.id === selectedPlotId)) &&
      activePlots.length > 0
    ) {
      setSelectedPlotId(activePlots[0].id);
    }
  }, [activePlots, selectedPlotId]);

  const selectedIndex = Math.max(
    0,
    activePlots.findIndex((p) => p.id === selectedPlotId)
  );
  const selectedPlot = activePlots[selectedIndex] ?? activePlots[0];
  const selectedCycle =
    activeCycles.find((c) => c.plotId === selectedPlot?.id) ??
    cycles.find((c) => c.plotId === selectedPlot?.id);

  const selectedMetrics =
    selectedCycle && selectedPlot
      ? calculateCycleMetrics(
          selectedCycle,
          selectedPlot,
          transactions,
          overheadByPlot[selectedPlot.id] ?? 0
        )
      : null;

  const selectedHasBoundary = (selectedPlot?.boundaryPoints?.length ?? 0) >= 3;
  const defaultCenter: GeoPoint = {
    lat: latitude ?? DEFAULT_THAI_PROVINCE.latitude,
    lng: longitude ?? DEFAULT_THAI_PROVINCE.longitude,
  };

  const todayIso = getTodayIso();
  const daysToNextTask = upcomingActivity ? diffDays(todayIso, upcomingActivity.plannedDate) : null;
  const countdownText =
    daysToNextTask === null
      ? "--"
      : daysToNextTask <= 0
      ? "วันนี้"
      : `${String(daysToNextTask).padStart(2, "0")} วัน`;

  const handleApplyBoundary = async ({
    areaSqWah,
    points,
  }: {
    areaSqWah: number;
    points: GeoPoint[];
  }) => {
    if (!selectedPlot) return;
    await db.plots.put(
      touchMeta({
        ...selectedPlot,
        areaSqWah: areaSqWah > 0 ? areaSqWah : selectedPlot.areaSqWah,
        boundaryPoints: points.length >= 3 ? points : undefined,
      })
    );
  };

  return (
    <>
      <section
        aria-label="ศูนย์ควบคุมแปลงเกษตรภาคสนาม"
        className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-card)]"
      >
        <div className="relative lg:min-h-[560px]">
          {/* Interactive Real Satellite Map + Plot Polygon Boundaries */}
          <div className="relative h-[300px] w-full sm:h-[360px] lg:absolute lg:inset-0 lg:h-full">
            <FarmSatelliteCanvas
              plots={activePlots}
              selectedPlotId={selectedPlot?.id ?? ""}
              onSelectPlot={setSelectedPlotId}
              defaultCenter={defaultCenter}
            />

            {/* Top-left Farm & Date Telemetry Pills */}
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[calc(100%-156px)] flex-wrap items-center gap-2 sm:top-5 sm:left-5 lg:max-w-[calc(100%-220px)]">
              <div className="pointer-events-auto inline-flex min-w-0 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md">
                <span className="status-dot shrink-0 bg-[var(--accent)]" aria-hidden="true" />
                <span className="truncate">
                  {farmName ?? "Cals Farm"}
                  {province
                    ? province === "กรุงเทพมหานคร"
                      ? ` · ${province}`
                      : ` · จ.${province}`
                    : ""}
                </span>
              </div>
              <span className="font-mono-num pointer-events-auto hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] px-3 py-1 text-[11px] text-[var(--text-secondary)] shadow-[var(--shadow-card)] backdrop-blur-md sm:inline-block">
                {formatThaiDate(todayIso, calendarMode, "short")}
              </span>
            </div>

            {/* Subtle prompt when selected plot has no saved boundary yet */}
            {selectedPlot && !selectedHasBoundary && (
              <button
                type="button"
                onClick={() => setMapModalOpen(true)}
                className="pointer-events-auto absolute bottom-3 left-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--accent)]/55 bg-[var(--bg-glass)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:bg-[var(--bg-card)] lg:bottom-5 lg:left-[324px]"
              >
                <MapPin aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
                <span>ยังไม่มีขอบแปลงนี้ · วาดขอบแปลง</span>
              </button>
            )}

            {/* Left-edge readability vignette on desktop adapted to active canvas theme */}
            <div
              aria-hidden="true"
              style={{
                background:
                  "linear-gradient(to right, color-mix(in srgb, var(--bg-canvas) 76%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) 32%, transparent) 55%, transparent 100%)",
              }}
              className="pointer-events-none absolute inset-y-0 left-0 z-[5] hidden w-[340px] lg:block"
            />
          </div>

          {/* Left Rail Cards & Selected Plot Telemetry HUD */}
          <div className="relative z-10 border-t border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 sm:p-6 lg:pointer-events-none lg:min-h-[560px] lg:border-t-0 lg:bg-transparent lg:p-6 lg:pt-16">
            {/* Left Rail Cards (Active Cycles + Next Window) */}
            <div className="flex w-full flex-col gap-4 sm:gap-6 lg:pointer-events-auto lg:w-72">
              {/* Card A: Active Cycles */}
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-glass)] p-4 shadow-[var(--shadow-card)] backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium tracking-wider text-[var(--text-secondary)]">
                    รอบผลิตที่ดำเนินการ:{" "}
                    <strong className="font-mono-num text-[var(--text-primary)]">{activeCycles.length}</strong>
                  </span>
                  <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                    กำลังทำ
                  </span>
                </div>

                {/* Luminous Avocado Plot Nodes */}
                <div className="my-3 flex flex-wrap items-center gap-2.5">
                  {activePlots.slice(0, 6).map((p) => {
                    const active = p.id === selectedPlot?.id;
                    const Icon = p.enterpriseType === "perennial" ? TreeDeciduous : Sprout;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlotId(p.id)}
                        title={p.name}
                        aria-label={`โฟกัสแปลง ${p.name}`}
                        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full p-0 transition-transform ${
                          active
                            ? "scale-105 bg-[var(--accent)] text-[var(--accent-fg)] ring-2 ring-[var(--text-primary)]/40"
                            : "border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                        }`}
                      >
                        <Icon aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  {activeCycles.length === 0 ? (
                    <div className="rounded-lg bg-[var(--bg-raised)]/80 px-3 py-2 text-xs text-[var(--text-secondary)]">
                      ยังไม่มีรอบผลิตที่เปิดอยู่
                    </div>
                  ) : (
                    activeCycles.slice(0, 3).map((cyc) => {
                      const p = plots.find((pl) => pl.id === cyc.plotId);
                      const m = p
                        ? calculateCycleMetrics(cyc, p, transactions, overheadByPlot[p.id] ?? 0)
                        : null;
                      const isSel = cyc.plotId === selectedPlot?.id;
                      return (
                        <button
                          key={cyc.id}
                          type="button"
                          onClick={() => setSelectedPlotId(cyc.plotId)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-full border px-3.5 py-2 text-left transition-colors ${
                            isSel
                              ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-raised)]/70 hover:bg-[var(--bg-raised)]"
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {cyc.cropName}
                            </div>
                            <div className="truncate text-[11px] text-[var(--text-secondary)]">
                              {p?.name ?? "-"}
                            </div>
                          </div>
                          <span className="font-mono-num shrink-0 text-xs font-medium text-[var(--accent)]">
                            {m?.breakevenPricePerKg !== null &&
                            m?.breakevenPricePerKg !== undefined
                              ? `${formatBaht(m.breakevenPricePerKg, true)} บ.`
                              : "-"}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Card B: Next Field Window */}
              <Link
                href="/calendar"
                className="block rounded-xl border border-[var(--border-strong)] bg-[var(--bg-glass)] p-4 shadow-[var(--shadow-card)] backdrop-blur-md transition-colors hover:border-[var(--accent)]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[var(--text-secondary)]">
                    <CalendarClock aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>รอบงานถัดไป</span>
                  </span>
                  <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                    พ.ศ.
                  </span>
                </div>
                <div className="font-display-num mt-3 text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {countdownText}
                </div>
                <div className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                  {upcomingActivity ? upcomingActivity.title : "ยังไม่มีงานค้างในปฏิทิน"}
                </div>
              </Link>
            </div>

            {/* Selected Plot Telemetry HUD or Clean Farm Onboarding HUD */}
            {selectedPlot ? (
              <div className="mt-4 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-glass)] p-4 shadow-[var(--shadow-float)] backdrop-blur-md sm:mt-6 lg:pointer-events-auto lg:absolute lg:right-6 lg:bottom-6 lg:mt-0 lg:w-72">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {selectedPlot.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {selectedCycle ? (
                        <>
                          {selectedCycle.name} · คุ้มทุน{" "}
                          <span className="font-mono-num font-medium text-[var(--accent)]">
                            {selectedMetrics?.breakevenPricePerKg !== null &&
                            selectedMetrics?.breakevenPricePerKg !== undefined
                              ? `${formatBaht(selectedMetrics.breakevenPricePerKg, true)} บ./กก.`
                              : "-"}
                          </span>
                        </>
                      ) : (
                        "ยังไม่มีรอบปลูก"
                      )}
                    </p>
                  </div>
                  <Wheat aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                </div>

                <div className="font-mono-num mt-3 space-y-1 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--text-secondary)]">
                  <div>
                    {formatThaiArea(selectedPlot.areaSqWah)} (
                    {sqWahToSqMeters(selectedPlot.areaSqWah).toLocaleString("th-TH")} ตร.ม.)
                  </div>
                  <div>
                    ต้นทุนสะสม{" "}
                    <strong className="text-[var(--text-primary)]">
                      {formatBaht(selectedMetrics?.totalCost ?? 0)} บ.
                    </strong>
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5 text-[11px]">
                    <span
                      className={`status-dot ${
                        selectedHasBoundary ? "bg-[var(--accent)]" : "bg-[var(--text-muted)]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className={selectedHasBoundary ? "font-medium text-[var(--accent)]" : "text-[var(--text-secondary)]"}>
                      {selectedHasBoundary
                        ? `พิกัดขอบแปลง ${selectedPlot.boundaryPoints?.length ?? 0} จุด`
                        : "ยังไม่ได้วาดขอบแปลง"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMapModalOpen(true)}
                    className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/20"
                  >
                    <MapPin aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {selectedHasBoundary ? "แก้ขอบแปลง" : "วาดขอบแปลง"}
                    </span>
                  </button>
                  <Link
                    href={`/plots/${selectedPlot.id}`}
                    className="flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/80 px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)]"
                  >
                    <span className="truncate">รายละเอียด</span>
                    <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-4 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-glass)] p-4 shadow-[var(--shadow-float)] backdrop-blur-md sm:mt-6 lg:pointer-events-auto lg:absolute lg:right-6 lg:bottom-6 lg:mt-0 lg:w-80">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      เริ่มต้นบันทึกฟาร์มจริง
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      เพิ่มแปลงแรกและวาดกรอบบนแผนที่ดาวเทียม หรืออ่านคู่มือทีละขั้นตอนก่อนเริ่มใช้งาน
                    </p>
                  </div>
                  <Sprout aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    href="/plots"
                    className="btn-field btn-primary h-9 min-h-0 px-3 text-xs"
                  >
                    <MapPin aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">สร้างแปลงแรก</span>
                  </Link>
                  <button
                    type="button"
                    onClick={openTutorialTour}
                    className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)]/80 px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)]"
                  >
                    <Play aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span className="truncate">เริ่มทัวร์สอน</span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                  <Link
                    href="/tutorial"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    <BookOpen aria-hidden="true" strokeWidth={1.5} className="h-3 w-3" />
                    <span>คู่มือละเอียด</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    เปิด &quot;ฟาร์มตัวอย่าง&quot; ในตั้งค่า
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedPlot && (
        <MapAreaMeasureModal
          open={mapModalOpen}
          onClose={() => setMapModalOpen(false)}
          initialPoints={selectedPlot.boundaryPoints ?? []}
          defaultCenter={defaultCenter}
          onApply={handleApplyBoundary}
        />
      )}
    </>
  );
}
