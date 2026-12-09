import type { Plot, ProfitShareRule, WeightUnit } from "@/db/types";
import { roundBaht } from "./money";

export function getShareRecipientLabel(shareWith?: "landowner" | "worker"): string {
  return shareWith === "worker" ? "ลูกจ้าง" : "เจ้าของที่";
}

export function resolveEffectiveProfitShareRule(
  cycleRule?: ProfitShareRule,
  plot?: Pick<Plot, "ownership" | "sharePercent">
): ProfitShareRule | undefined {
  if (cycleRule?.enabled) {
    return {
      ...cycleRule,
      shareWith:
        cycleRule.shareWith ?? (plot?.ownership === "shared_worker" ? "worker" : "landowner"),
    };
  }
  if (
    plot &&
    (plot.ownership === "shared_profit" || plot.ownership === "shared_worker") &&
    (plot.sharePercent ?? 0) > 0
  ) {
    const pct = Math.min(100, Math.max(0, plot.sharePercent ?? 0));
    return {
      enabled: true,
      landownerPercent: pct,
      farmerPercent: roundBaht(100 - pct),
      shareBasis: "gross_revenue",
      shareWith: plot.ownership === "shared_worker" ? "worker" : "landowner",
    };
  }
  return undefined;
}

export function convertWeightToKg(weight: number, unit: WeightUnit, kgPerKwian = 1000): number {
  const safe = Math.max(0, weight);
  if (unit === "ton") return roundBaht(safe * 1000);
  if (unit === "kwian") return roundBaht(safe * kgPerKwian);
  return roundBaht(safe);
}

export interface HarvestSaleInput {
  grossWeightKg: number;
  moistureOrTareDeductionKg: number;
  pricePerKg: number;
  transportCost: number;
  brokerFee: number;
  otherDeduction: number;
  profitShareRule?: ProfitShareRule;
  cycleDirectCostForShare?: number;
}

export interface HarvestSaleCalculation {
  netWeightKg: number;
  grossRevenue: number;
  totalSellingExpenses: number;
  landownerShareAmount: number;
  netFarmerRevenue: number;
}

export function calculateHarvestSale(input: HarvestSaleInput): HarvestSaleCalculation {
  const grossW = Math.max(0, input.grossWeightKg);
  const deductionW = Math.max(0, input.moistureOrTareDeductionKg);
  const netWeightKg = roundBaht(Math.max(0, grossW - deductionW));
  const price = Math.max(0, input.pricePerKg);

  const grossRevenue = roundBaht(netWeightKg * price);
  const transport = Math.max(0, input.transportCost);
  const broker = Math.max(0, input.brokerFee);
  const other = Math.max(0, input.otherDeduction);
  const totalSellingExpenses = roundBaht(transport + broker + other);

  const afterSellingExpenses = roundBaht(grossRevenue - totalSellingExpenses);

  let landownerShareAmount = 0;
  if (input.profitShareRule?.enabled && input.profitShareRule.landownerPercent > 0) {
    const pct = Math.min(100, Math.max(0, input.profitShareRule.landownerPercent)) / 100;
    if (input.profitShareRule.shareBasis === "net_after_direct_cost") {
      const base = Math.max(0, afterSellingExpenses - Math.max(0, input.cycleDirectCostForShare ?? 0));
      landownerShareAmount = roundBaht(base * pct);
    } else {
      landownerShareAmount = roundBaht(grossRevenue * pct);
    }
  }

  const netFarmerRevenue = roundBaht(afterSellingExpenses - landownerShareAmount);

  return {
    netWeightKg,
    grossRevenue,
    totalSellingExpenses,
    landownerShareAmount,
    netFarmerRevenue,
  };
}
