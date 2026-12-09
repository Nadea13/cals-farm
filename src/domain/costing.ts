import type {
  CostCategory,
  Cycle,
  Debt,
  LedgerScope,
  OverheadAllocationMethod,
  PaymentMethod,
  Plot,
  Transaction,
} from "@/db/types";
import { sqWahToRaiDecimal } from "./area";
import { resolveEffectiveProfitShareRule } from "./harvestMath";
import { distributeProportional, roundBaht } from "./money";

export interface LedgerFlags {
  affectsCashflow: boolean;
  affectsPlotCost: boolean;
}

/**
 * Enforces the Double-Counting Prevention Rules (Spec Section 3.3).
 */
export function resolveLedgerFlags(
  ledgerScope: LedgerScope,
  paymentMethod: PaymentMethod,
  interestAffectsPlotCost = false
): LedgerFlags {
  switch (ledgerScope) {
    case "inventory_purchase":
      // Buying into warehouse never counts as plot cost immediately (counted only when issued)
      return {
        affectsCashflow: paymentMethod === "cash" || paymentMethod === "transfer",
        affectsPlotCost: false,
      };
    case "plot_direct":
    case "farm_overhead":
      if (paymentMethod === "stock_issue") {
        // Issuing from warehouse affects plot cost, not cashflow
        return { affectsCashflow: false, affectsPlotCost: true };
      }
      if (paymentMethod === "credit_shop" || paymentMethod === "baac_credit") {
        // Direct-to-plot credit purchase affects plot cost now; cashflow happens later on repayment
        return { affectsCashflow: false, affectsPlotCost: true };
      }
      return { affectsCashflow: true, affectsPlotCost: true };
    case "debt_repayment":
      // Repaying principal is cash outflow only; interest can optionally count as cost
      return {
        affectsCashflow: true,
        affectsPlotCost: interestAffectsPlotCost,
      };
    case "labor_advance":
      // Cash advance leaves pocket now; plot cost is only recognized upon work/settlement
      return {
        affectsCashflow: true,
        affectsPlotCost: false,
      };
    default:
      return { affectsCashflow: true, affectsPlotCost: true };
  }
}

export function calculateOverheadAllocation(
  overheadTotal: number,
  plots: Plot[],
  method: OverheadAllocationMethod
): Record<string, number> {
  const activePlots = plots.filter((p) => !p.deletedAt && p.isActive);
  if (method === "none" || activePlots.length === 0 || overheadTotal <= 0) {
    const zeroMap: Record<string, number> = {};
    for (const p of plots) zeroMap[p.id] = 0;
    return zeroMap;
  }

  const weights = activePlots.map((p) => ({
    id: p.id,
    weight: method === "area" ? Math.max(0, p.areaSqWah) : 1,
  }));

  return distributeProportional(overheadTotal, weights);
}

export interface CycleMetrics {
  cycleId: string;
  plotId: string;
  areaRai: number;
  directCost: number;
  allocatedOverhead: number;
  totalCost: number;
  costPerRai: number | null;
  actualRevenue: number;
  netProfit: number;
  grossExpectedRevenue: number;
  expectedShareDeduction: number;
  expectedRevenue: number;
  projectedNetProfit: number;
  breakevenPricePerKg: number | null;
  breakevenYieldKg: number | null;
  breakevenYieldPerRai: number | null;
}

export function calculateCycleMetrics(
  cycle: Cycle,
  plot: Plot | undefined,
  transactions: Transaction[],
  allocatedOverhead = 0
): CycleMetrics {
  const activeTx = transactions.filter((t) => !t.deletedAt && t.cycleId === cycle.id && t.affectsPlotCost);

  const directCost = roundBaht(
    activeTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
  );
  const actualRevenue = roundBaht(
    activeTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
  );
  const overhead = roundBaht(allocatedOverhead);
  const totalCost = roundBaht(directCost + overhead);
  const areaRai = plot ? sqWahToRaiDecimal(plot.areaSqWah) : 0;

  const costPerRai = areaRai > 0 ? roundBaht(totalCost / areaRai) : null;
  const netProfit = roundBaht(actualRevenue - totalCost);

  const grossExpectedRevenue = roundBaht(
    Math.max(0, cycle.targetYieldKg) * Math.max(0, cycle.targetPricePerKg)
  );
  const effectiveShare = resolveEffectiveProfitShareRule(cycle.profitShareRule, plot);
  let expectedShareDeduction = 0;
  let farmerGrossRatio = 1;
  if (effectiveShare?.enabled && effectiveShare.landownerPercent > 0) {
    const pct = Math.min(100, Math.max(0, effectiveShare.landownerPercent)) / 100;
    if (effectiveShare.shareBasis === "net_after_direct_cost") {
      expectedShareDeduction = roundBaht(Math.max(0, grossExpectedRevenue - directCost) * pct);
    } else {
      expectedShareDeduction = roundBaht(grossExpectedRevenue * pct);
      farmerGrossRatio = Math.max(0, 1 - pct);
    }
  }
  const expectedRevenue = roundBaht(Math.max(0, grossExpectedRevenue - expectedShareDeduction));
  const projectedNetProfit = roundBaht((actualRevenue > 0 ? actualRevenue : expectedRevenue) - totalCost);

  const breakevenPricePerKg =
    cycle.targetYieldKg > 0 && farmerGrossRatio > 0
      ? roundBaht(totalCost / (cycle.targetYieldKg * farmerGrossRatio))
      : null;

  const breakevenYieldKg =
    cycle.targetPricePerKg > 0 && farmerGrossRatio > 0
      ? roundBaht(totalCost / (cycle.targetPricePerKg * farmerGrossRatio))
      : null;

  const breakevenYieldPerRai =
    breakevenYieldKg !== null && areaRai > 0 ? roundBaht(breakevenYieldKg / areaRai) : null;

  return {
    cycleId: cycle.id,
    plotId: cycle.plotId,
    areaRai,
    directCost,
    allocatedOverhead: overhead,
    totalCost,
    costPerRai,
    actualRevenue,
    netProfit,
    grossExpectedRevenue,
    expectedShareDeduction,
    expectedRevenue,
    projectedNetProfit,
    breakevenPricePerKg,
    breakevenYieldKg,
    breakevenYieldPerRai,
  };
}

export interface CategoryBreakdownItem {
  category: CostCategory;
  amount: number;
  percent: number;
}

export interface FarmSummary {
  totalPlotCost: number;
  totalFarmOverhead: number;
  totalFarmRevenue: number;
  totalNetProfit: number;
  cashInflow: number;
  cashOutflow: number;
  netCashflow: number;
  totalOpenDebt: number;
  categoryBreakdown: CategoryBreakdownItem[];
}

export function calculateFarmSummary(
  plots: Plot[],
  cycles: Cycle[],
  transactions: Transaction[],
  debts: Debt[],
  overheadMethod: OverheadAllocationMethod = "area"
): FarmSummary {
  const validTx = transactions.filter((t) => !t.deletedAt);

  const cashInflow = roundBaht(
    validTx.filter((t) => t.affectsCashflow && t.type === "income").reduce((s, t) => s + t.amount, 0)
  );
  const cashOutflow = roundBaht(
    validTx.filter((t) => t.affectsCashflow && t.type === "expense").reduce((s, t) => s + t.amount, 0)
  );
  const netCashflow = roundBaht(cashInflow - cashOutflow);

  const totalFarmOverhead = roundBaht(
    validTx
      .filter((t) => t.affectsPlotCost && t.type === "expense" && t.ledgerScope === "farm_overhead")
      .reduce((s, t) => s + t.amount, 0)
  );

  const directPlotExpenses = validTx.filter(
    (t) => t.affectsPlotCost && t.type === "expense" && t.ledgerScope !== "farm_overhead"
  );
  const totalDirectCost = roundBaht(directPlotExpenses.reduce((s, t) => s + t.amount, 0));

  // Keep overhead allocated consistently across active plots when inspecting cycle metrics
  const allocatedByPlot = calculateOverheadAllocation(totalFarmOverhead, plots, overheadMethod);
  const allocatedSum =
    overheadMethod === "none"
      ? 0
      : roundBaht(Object.values(allocatedByPlot).reduce((s, v) => s + v, 0));

  const totalPlotCost = roundBaht(
    totalDirectCost + (overheadMethod === "none" ? totalFarmOverhead : allocatedSum)
  );

  const totalFarmRevenue = roundBaht(
    validTx.filter((t) => t.affectsPlotCost && t.type === "income").reduce((s, t) => s + t.amount, 0)
  );
  const totalNetProfit = roundBaht(totalFarmRevenue - totalPlotCost);

  const totalOpenDebt = roundBaht(
    debts.filter((d) => !d.deletedAt && d.status !== "paid").reduce((s, d) => s + d.remainingPrincipal, 0)
  );

  // Category breakdown across all plot-cost expenses (including overhead)
  const allCostExpenses = validTx.filter((t) => t.affectsPlotCost && t.type === "expense");
  const catMap = new Map<CostCategory, number>();
  for (const tx of allCostExpenses) {
    catMap.set(tx.category, roundBaht((catMap.get(tx.category) ?? 0) + tx.amount));
  }
  const grandCost = Array.from(catMap.values()).reduce((s, v) => s + v, 0);
  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: grandCost > 0 ? roundBaht((amount / grandCost) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  void cycles;

  return {
    totalPlotCost,
    totalFarmOverhead,
    totalFarmRevenue,
    totalNetProfit,
    cashInflow,
    cashOutflow,
    netCashflow,
    totalOpenDebt,
    categoryBreakdown,
  };
}

export const COST_CATEGORY_LABELS: Record<CostCategory, string> = {
  seed_seedling: "เมล็ดพันธุ์/กล้า",
  fertilizer: "ปุ๋ยบำรุง",
  pesticide_herbicide: "ยาป้องกันกำจัดศัตรูพืช/ฮอร์โมน",
  fuel_energy: "น้ำมันเชื้อเพลิง",
  labor_wage: "ค่าแรงคนงาน",
  contractor_service: "ค่าเหมาไถ-หว่าน-เกี่ยว",
  water_electricity: "ค่าน้ำ-ค่าไฟฟ้า",
  land_rent: "ค่าเช่าที่ดิน",
  equipment_repair: "ซ่อมบำรุง/อุปกรณ์",
  transport_broker: "ค่าขนส่ง/นายหน้า",
  interest_fee: "ดอกเบี้ย/ค่าธรรมเนียม",
  harvest_sale: "ขายผลผลิต",
  other: "อื่นๆ",
};
