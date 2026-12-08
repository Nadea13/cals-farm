import { describe, expect, it } from "vitest";
import { calculateStockIssue, calculateWeightedAvgCost } from "../inventoryCosting";

describe("Inventory weighted average costing engine", () => {
  it("recalculates weighted moving average across multiple purchases", () => {
    // 100 kg @ 18 THB + 100 kg @ 22 THB => 200 kg @ 20 THB
    const res = calculateWeightedAvgCost(100, 18, 100, 22);
    expect(res.newQty).toBe(200);
    expect(res.newAvgUnitCost).toBe(20);
    expect(res.totalPurchaseCost).toBe(2200);
  });

  it("computes issue value and detects stock shortage", () => {
    const normal = calculateStockIssue(150, 22, 50);
    expect(normal.hasShortage).toBe(false);
    expect(normal.issueCost).toBe(1100);
    expect(normal.remainingQtyAfter).toBe(100);

    const short = calculateStockIssue(40, 22, 60);
    expect(short.hasShortage).toBe(true);
    expect(short.shortageQty).toBe(20);
    expect(short.remainingQtyAfter).toBe(0);
  });
});
