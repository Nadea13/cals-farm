"use client";

import { CloudSun, LayoutGrid, SlidersHorizontal, Store } from "lucide-react";
import { useState } from "react";
import { FilterPillTabs, type FilterPillTabItem } from "@/components/ui/FilterPillTabs";
import { LocalPriceTracker } from "@/features/simulator/LocalPriceTracker";
import { WeatherAdvisoryCard } from "@/features/simulator/WeatherAdvisoryCard";
import { WhatIfSimulatorPanel } from "@/features/simulator/WhatIfSimulatorPanel";

type SimulatorTab = "all" | "whatif" | "weather" | "prices";

const SIMULATOR_TABS: readonly FilterPillTabItem<SimulatorTab>[] = [
  { id: "all", label: "ทั้งหมด", icon: LayoutGrid },
  { id: "whatif", label: "จำลองกำไร", icon: SlidersHorizontal },
  { id: "weather", label: "อากาศ 7 วัน", icon: CloudSun },
  { id: "prices", label: "ราคาล้ง & เกณฑ์พืช", icon: Store },
];

export default function SimulatorPage() {
  const [tab, setTab] = useState<SimulatorTab>("all");

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          จำลองสถานการณ์ อากาศสด &amp; ราคาล้ง
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          เครื่องมือช่วยตัดสินใจสำหรับเกษตรกร: ลองปรับราคา-ผลผลิต เช็กฝนลมก่อนพ่นยา และเปรียบเทียบราคาล้ง
        </p>
      </div>

      <FilterPillTabs
        items={SIMULATOR_TABS}
        value={tab}
        onChange={setTab}
        ariaLabel="หมวดเครื่องมือจำลองสถานการณ์และสภาพอากาศ"
      />

      {(tab === "all" || tab === "whatif") && <WhatIfSimulatorPanel />}
      {(tab === "all" || tab === "weather") && <WeatherAdvisoryCard />}
      {(tab === "all" || tab === "prices") && <LocalPriceTracker />}
    </div>
  );
}
