import { describe, expect, it } from "vitest";
import type { Cycle, Debt, Plot, Transaction } from "@/db/types";
import {
  calculateCycleMetrics,
  calculateFarmSummary,
  calculateOverheadAllocation,
  resolveLedgerFlags,
} from "../costing";

const baseMeta = {
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
  syncStatus: "local_only" as const,
};

describe("Costing, double-counting invariants & breakeven engine", () => {
  it("enforces all Double-Counting Prevention Rules", () => {
    expect(resolveLedgerFlags("inventory_purchase", "cash")).toEqual({
      affectsCashflow: true,
      affectsPlotCost: false,
    });
    expect(resolveLedgerFlags("inventory_purchase", "credit_shop")).toEqual({
      affectsCashflow: false,
      affectsPlotCost: false,
    });
    expect(resolveLedgerFlags("plot_direct", "stock_issue")).toEqual({
      affectsCashflow: false,
      affectsPlotCost: true,
    });
    expect(resolveLedgerFlags("plot_direct", "cash")).toEqual({
      affectsCashflow: true,
      affectsPlotCost: true,
    });
    expect(resolveLedgerFlags("plot_direct", "credit_shop")).toEqual({
      affectsCashflow: false,
      affectsPlotCost: true,
    });
    expect(resolveLedgerFlags("debt_repayment", "transfer", false)).toEqual({
      affectsCashflow: true,
      affectsPlotCost: false,
    });
    expect(resolveLedgerFlags("labor_advance", "cash")).toEqual({
      affectsCashflow: true,
      affectsPlotCost: false,
    });
  });

  it("allocates farm overhead proportionally by areaSqWah without losing satang", () => {
    const plots: Plot[] = [
      { ...baseMeta, id: "p1", name: "นา", enterpriseType: "annual_crop", areaSqWah: 4000, ownership: "owned", isActive: true },
      { ...baseMeta, id: "p2", name: "สวน", enterpriseType: "perennial", areaSqWah: 2000, ownership: "owned", isActive: true },
      { ...baseMeta, id: "p3", name: "ร้าง", enterpriseType: "mixed", areaSqWah: 2000, ownership: "owned", isActive: false },
    ];
    const alloc = calculateOverheadAllocation(1000, plots, "area");
    expect(alloc.p3).toBeUndefined();
    expect(Number((alloc.p1 + alloc.p2).toFixed(2))).toBe(1000);
    expect(alloc.p1).toBe(666.67);
    expect(alloc.p2).toBe(333.33);
  });

  it("computes cycle metrics and guards against division by zero", () => {
    const plot: Plot = {
      ...baseMeta,
      id: "p1",
      name: "แปลงนา",
      enterpriseType: "annual_crop",
      areaSqWah: 4000, // 10 ไร่
      ownership: "owned",
      isActive: true,
    };
    const cycle: Cycle = {
      ...baseMeta,
      id: "c1",
      plotId: "p1",
      name: "นาปี 69",
      cropCategory: "rice",
      cropName: "ข้าว",
      cycleKind: "crop_cycle",
      isEstablishmentPhase: false,
      startDate: "2026-06-01",
      targetYieldKg: 5000,
      targetPricePerKg: 12,
      status: "active",
    };
    const txs: Transaction[] = [
      {
        ...baseMeta,
        id: "t1",
        date: "2026-06-10",
        type: "expense",
        ledgerScope: "plot_direct",
        category: "fertilizer",
        title: "เบิกปุ๋ย",
        amount: 20000,
        plotId: "p1",
        cycleId: "c1",
        paymentMethod: "stock_issue",
        affectsCashflow: false,
        affectsPlotCost: true,
        attachmentIds: [],
      },
      {
        ...baseMeta,
        id: "t2",
        date: "2026-06-15",
        type: "expense",
        ledgerScope: "inventory_purchase",
        category: "fertilizer",
        title: "ซื้อเข้าคลัง",
        amount: 50000,
        plotId: null,
        cycleId: "c1", // even if tagged, affectsPlotCost is false!
        paymentMethod: "cash",
        affectsCashflow: true,
        affectsPlotCost: false,
        attachmentIds: [],
      },
    ];

    const metrics = calculateCycleMetrics(cycle, plot, txs, 5000);
    expect(metrics.directCost).toBe(20000);
    expect(metrics.allocatedOverhead).toBe(5000);
    expect(metrics.totalCost).toBe(25000);
    expect(metrics.costPerRai).toBe(2500);
    expect(metrics.breakevenPricePerKg).toBe(5);
    expect(metrics.breakevenYieldKg).toBe(2083.33);
    expect(metrics.breakevenYieldPerRai).toBe(208.33);

    // Zero yield / zero price safety
    const zeroMetrics = calculateCycleMetrics(
      { ...cycle, targetYieldKg: 0, targetPricePerKg: 0 },
      plot,
      txs,
      0
    );
    expect(zeroMetrics.breakevenPricePerKg).toBeNull();
    expect(zeroMetrics.breakevenYieldKg).toBeNull();
  });

  it("separates cashflow and plot cost in FarmSummary", () => {
    const plots: Plot[] = [
      { ...baseMeta, id: "p1", name: "นา", enterpriseType: "annual_crop", areaSqWah: 4000, ownership: "owned", isActive: true },
    ];
    const txs: Transaction[] = [
      {
        ...baseMeta,
        id: "t1",
        date: "2026-06-01",
        type: "expense",
        ledgerScope: "inventory_purchase",
        category: "fertilizer",
        title: "ซื้อเข้าคลังเงินเชื่อ",
        amount: 10000,
        paymentMethod: "credit_shop",
        affectsCashflow: false,
        affectsPlotCost: false,
        attachmentIds: [],
      },
      {
        ...baseMeta,
        id: "t2",
        date: "2026-06-05",
        type: "expense",
        ledgerScope: "plot_direct",
        category: "fertilizer",
        title: "เบิกปุ๋ยใช้แปลง",
        amount: 4000,
        plotId: "p1",
        cycleId: "c1",
        paymentMethod: "stock_issue",
        affectsCashflow: false,
        affectsPlotCost: true,
        attachmentIds: [],
      },
    ];
    const debts: Debt[] = [
      {
        ...baseMeta,
        id: "d1",
        creditorName: "ร้านปุ๋ย",
        debtType: "ag_shop_credit",
        title: "เงินเชื่อ",
        principalAmount: 10000,
        remainingPrincipal: 10000,
        annualInterestRate: 0,
        startDate: "2026-06-01",
        status: "open",
      },
    ];

    const summary = calculateFarmSummary(plots, [], txs, debts, "area");
    expect(summary.totalPlotCost).toBe(4000);
    expect(summary.cashOutflow).toBe(0);
    expect(summary.totalOpenDebt).toBe(10000);
  });

  it("deducts plot/cycle profit-share % from expected revenue and adjusts breakeven price", () => {
    const plot: Plot = {
      ...baseMeta,
      id: "p-worker",
      name: "สวนยางแบ่งลูกจ้าง",
      enterpriseType: "perennial",
      areaSqWah: 4000,
      ownership: "shared_worker",
      sharePercent: 40,
      isActive: true,
    };
    const cycle: Cycle = {
      ...baseMeta,
      id: "c-worker",
      plotId: "p-worker",
      name: "กรีดยาง 69",
      cropCategory: "rubber_palm",
      cropName: "ยางพารา",
      cycleKind: "perennial_season",
      isEstablishmentPhase: false,
      startDate: "2026-01-01",
      targetYieldKg: 1000,
      targetPricePerKg: 30, // gross 30,000 -> 40% share = 12,000 -> net expected = 18,000
      status: "active",
    };
    const txs: Transaction[] = [
      {
        ...baseMeta,
        id: "t-w1",
        date: "2026-02-01",
        type: "expense",
        ledgerScope: "plot_direct",
        category: "fertilizer",
        title: "ปุ๋ยสวนยาง",
        amount: 9000,
        plotId: "p-worker",
        cycleId: "c-worker",
        paymentMethod: "cash",
        affectsCashflow: true,
        affectsPlotCost: true,
        attachmentIds: [],
      },
    ];

    const m = calculateCycleMetrics(cycle, plot, txs, 0);
    expect(m.grossExpectedRevenue).toBe(30000);
    expect(m.expectedShareDeduction).toBe(12000);
    expect(m.expectedRevenue).toBe(18000);
    expect(m.projectedNetProfit).toBe(9000); // 18,000 - 9,000
    expect(m.breakevenPricePerKg).toBe(15); // 9,000 / (1000 * 0.6) = 15 บ./กก.
  });
});
