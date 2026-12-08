"use client";

import {
  Droplets,
  FlaskConical,
  LayoutGrid,
  Ruler,
  Scale,
  Sprout,
  Tractor,
} from "lucide-react";
import { useState } from "react";
import { FilterPillTabs } from "@/components/ui/FilterPillTabs";
import { AreaConverterTool } from "@/features/calculators/AreaConverterTool";
import { ContractorFeeTool } from "@/features/calculators/ContractorFeeTool";
import { NpkBlenderTool } from "@/features/calculators/NpkBlenderTool";
import { QuickBreakevenTool } from "@/features/calculators/QuickBreakevenTool";
import { SeedSpacingTool } from "@/features/calculators/SeedSpacingTool";
import { SprayMixTool } from "@/features/calculators/SprayMixTool";
import { TransactionFormModal, type TransactionPrefill } from "@/features/ledger/TransactionFormModal";

const TOOLS = [
  { id: "all", label: "ทั้งหมด", icon: LayoutGrid },
  { id: "area", label: "แปลงพื้นที่ไทย", icon: Ruler },
  { id: "npk", label: "ผสมแม่ปุ๋ย NPK", icon: FlaskConical },
  { id: "spray", label: "ผสมยาพ่น/โดรน", icon: Droplets },
  { id: "seed", label: "เมล็ด/กล้า/ระยะปลูก", icon: Sprout },
  { id: "contractor", label: "ค่าเหมาไถ-เกี่ยว", icon: Tractor },
  { id: "breakeven", label: "จุดคุ้มทุนด่วน", icon: Scale },
] as const;

export default function CalculatorsPage() {
  const [selectedTool, setSelectedTool] = useState<(typeof TOOLS)[number]["id"]>("all");
  const [prefill, setPrefill] = useState<TransactionPrefill | null>(null);

  const show = (id: (typeof TOOLS)[number]["id"]) => selectedTool === "all" || selectedTool === id;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          เครื่องมือคำนวณเกษตร
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          คำนวณพื้นที่ สูตรปุ๋ย อัตราผสมยา ปริมาณพันธุ์ ค่าเหมา และจุดคุ้มทุน พร้อมลงบัญชีแปลงได้ทันที
        </p>
      </div>

      <FilterPillTabs
        ariaLabel="เลือกเครื่องมือคำนวณ"
        items={TOOLS}
        value={selectedTool}
        onChange={setSelectedTool}
      />

      <div className="space-y-4 sm:space-y-6">
        {show("area") && <AreaConverterTool />}
        {show("npk") && <NpkBlenderTool onQuickExpense={setPrefill} />}
        {show("spray") && <SprayMixTool onQuickExpense={setPrefill} />}
        {show("seed") && <SeedSpacingTool onQuickExpense={setPrefill} />}
        {show("contractor") && <ContractorFeeTool onQuickExpense={setPrefill} />}
        {show("breakeven") && <QuickBreakevenTool />}
      </div>

      <TransactionFormModal
        open={Boolean(prefill)}
        onClose={() => setPrefill(null)}
        prefill={prefill}
      />
    </div>
  );
}
