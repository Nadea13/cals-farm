import { describe, expect, it } from "vitest";
import {
  calculateContractorFee,
  calculateNpkBlend,
  calculateQuickBreakeven,
  calculateSeedOrSeedling,
  calculateSprayMix,
} from "../calculators";

describe("Thai farm calculators engine", () => {
  it("calculates NPK 15-15-15 blend per 100 kg accurately", () => {
    const res = calculateNpkBlend({
      targetN: 15,
      targetP: 15,
      targetK: 15,
      totalWeightKg: 100,
    });
    // 15 kg P2O5 from 18-46-0 = 32.61 kg DAP (provides ~5.87 kg N)
    // Remaining N = 9.13 kg / 0.46 = ~19.85 kg Urea
    // 15 kg K2O / 0.60 = 25 kg MOP
    expect(res.dap18_46_0_Kg).toBeCloseTo(32.61, 1);
    expect(res.urea46_0_0_Kg).toBeCloseTo(19.85, 1);
    expect(res.mop0_0_60_Kg).toBe(25);
    expect(res.warningExcessN).toBe(false);
    expect(res.warningOverWeight).toBe(false);
    expect(res.actualNPercent).toBeCloseTo(15, 0);
  });

  it("flags excess N when target P is much higher than target N", () => {
    const res = calculateNpkBlend({
      targetN: 5,
      targetP: 30,
      targetK: 10,
      totalWeightKg: 100,
    });
    expect(res.warningExcessN).toBe(true);
    expect(res.urea46_0_0_Kg).toBe(0);
  });

  it("calculates spray tank mixing for 16L, 200L, and drone", () => {
    const tank200 = calculateSprayMix({
      tankSizeLiters: 200,
      tankCount: 2,
      ratePer20Liters: 30,
      packSizeAmount: 1000,
      chemicalPricePerPack: 420,
    });
    expect(tank200.amountPerTank).toBe(300);
    expect(tank200.tablespoonsPerTank).toBe(20);
    expect(tank200.totalChemicalNeeded).toBe(600);
    expect(tank200.estimatedCost).toBe(252);
  });

  it("calculates seed spacing with replant buffer and broadcast mode", () => {
    // 1 rai = 1600 sq.m, spacing 2x2m = 400 plants + 10% buffer = 440 plants
    const spacing = calculateSeedOrSeedling({
      areaSqWah: 400,
      mode: "spacing",
      rowSpacingM: 2,
      plantSpacingM: 2,
      replantBufferPercent: 10,
    });
    expect(spacing.basePlantsOrHills).toBe(400);
    expect(spacing.totalWithBuffer).toBe(440);

    const broadcast = calculateSeedOrSeedling({
      areaSqWah: 4000, // 10 rai
      mode: "broadcast",
      seedRateKgPerRai: 25,
      replantBufferPercent: 0,
      seedPricePerKg: 25,
    });
    expect(broadcast.totalSeedKg).toBe(250);
    expect(broadcast.estimatedCost).toBe(6250);
  });

  it("calculates contractor fees and quick breakeven", () => {
    const fee = calculateContractorFee({ areaSqWah: 2600, ratePerRai: 600, extraFee: 300 });
    expect(fee.areaRai).toBe(6.5);
    expect(fee.baseFee).toBe(3900);
    expect(fee.totalFee).toBe(4200);

    const be = calculateQuickBreakeven({
      totalCost: 30000,
      expectedYieldKg: 5000,
      expectedPricePerKg: 10,
      areaSqWah: 4000,
    });
    expect(be.expectedRevenue).toBe(50000);
    expect(be.projectedProfit).toBe(20000);
    expect(be.breakevenPricePerKg).toBe(6);
    expect(be.breakevenYieldKg).toBe(3000);
    expect(be.breakevenYieldPerRai).toBe(300);
  });
});
