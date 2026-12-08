import { describe, expect, it } from "vitest";
import { calculateHarvestSale, convertWeightToKg } from "../harvestMath";

describe("Harvest sale & landowner profit-sharing math", () => {
  it("converts kg, ton, and kwian to kg", () => {
    expect(convertWeightToKg(2.5, "ton")).toBe(2500);
    expect(convertWeightToKg(3, "kwian", 1000)).toBe(3000);
    expect(convertWeightToKg(500, "kg")).toBe(500);
  });

  it("calculates moisture deduction, selling costs, and gross profit share", () => {
    const res = calculateHarvestSale({
      grossWeightKg: 10500,
      moistureOrTareDeductionKg: 500, // net 10,000 kg
      pricePerKg: 3, // gross 30,000 THB
      transportCost: 2000,
      brokerFee: 500,
      otherDeduction: 0,
      profitShareRule: {
        enabled: true,
        landownerPercent: 30,
        farmerPercent: 70,
        shareBasis: "gross_revenue",
      },
    });
    expect(res.netWeightKg).toBe(10000);
    expect(res.grossRevenue).toBe(30000);
    expect(res.totalSellingExpenses).toBe(2500);
    expect(res.landownerShareAmount).toBe(9000); // 30% of 30,000
    expect(res.netFarmerRevenue).toBe(18500); // 30,000 - 2,500 - 9,000
  });
});
