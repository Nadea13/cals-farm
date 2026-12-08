"use client";

import { LocalPriceTracker } from "@/features/simulator/LocalPriceTracker";
import { WeatherAdvisoryCard } from "@/features/simulator/WeatherAdvisoryCard";
import { WhatIfSimulatorPanel } from "@/features/simulator/WhatIfSimulatorPanel";

export default function SimulatorPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          จำลองสถานการณ์ (What-if), อากาศสด &amp; ราคาล้ง
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          เครื่องมือช่วยตัดสินใจสำหรับเกษตรกร: ลองปรับราคา-ผลผลิต เช็กฝนลมก่อนพ่นยา และเปรียบเทียบราคาล้ง
        </p>
      </div>

      <WhatIfSimulatorPanel />
      <WeatherAdvisoryCard />
      <LocalPriceTracker />
    </div>
  );
}
