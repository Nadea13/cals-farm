import { describe, expect, it } from "vitest";
import { generatePriceSensitivitySeries, simulateWhatIf } from "../whatIf";

describe("What-if simulator engine", () => {
  it("simulates price, yield, and cost deltas with safety margin", () => {
    const res = simulateWhatIf({
      baseCost: 40000,
      baseYieldKg: 5000,
      basePricePerKg: 10,
      priceDeltaPercent: 20, // 12 THB/kg
      yieldDeltaPercent: -10, // 4,500 kg
      extraCost: 5000, // 45,000 THB cost
    });
    expect(res.simulatedCost).toBe(45000);
    expect(res.simulatedYieldKg).toBe(4500);
    expect(res.simulatedPricePerKg).toBe(12);
    expect(res.simulatedRevenue).toBe(54000);
    expect(res.simulatedProfit).toBe(9000);
    expect(res.breakevenPricePerKg).toBe(10);
    expect(res.roiPercent).toBe(20);
    expect(res.safetyMarginPercent).toBeCloseTo(16.67, 2);
  });

  it("generates sensitivity series from -40% to +40%", () => {
    const series = generatePriceSensitivitySeries({
      baseCost: 30000,
      baseYieldKg: 3000,
      basePricePerKg: 12,
      priceDeltaPercent: 0,
      yieldDeltaPercent: 0,
      extraCost: 0,
    });
    expect(series).toHaveLength(9);
    expect(series[0].priceDeltaLabel).toBe("-40%");
    expect(series[8].priceDeltaLabel).toBe("+40%");
  });
});
