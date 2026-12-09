import { describe, expect, it } from "vitest";
import {
  calculateHarvestSale,
  convertWeightToKg,
  getShareRecipientLabel,
  resolveEffectiveProfitShareRule,
} from "../harvestMath";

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

  it("derives profit-share rule from plot ownership (shared_worker / shared_profit) & deducts from sale", () => {
    const workerRule = resolveEffectiveProfitShareRule(undefined, {
      ownership: "shared_worker",
      sharePercent: 40,
    });
    expect(workerRule).toEqual({
      enabled: true,
      landownerPercent: 40,
      farmerPercent: 60,
      shareBasis: "gross_revenue",
      shareWith: "worker",
    });
    expect(getShareRecipientLabel(workerRule?.shareWith)).toBe("ลูกจ้าง");

    const ownerRule = resolveEffectiveProfitShareRule(undefined, {
      ownership: "shared_profit",
      sharePercent: 25,
    });
    expect(getShareRecipientLabel(ownerRule?.shareWith)).toBe("เจ้าของที่");

    const saleRes = calculateHarvestSale({
      grossWeightKg: 1000,
      moistureOrTareDeductionKg: 0,
      pricePerKg: 20, // gross 20,000
      transportCost: 0,
      brokerFee: 0,
      otherDeduction: 0,
      profitShareRule: workerRule,
    });
    expect(saleRes.landownerShareAmount).toBe(8000); // 40% of 20,000
    expect(saleRes.netFarmerRevenue).toBe(12000);
  });
});
