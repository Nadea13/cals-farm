import { describe, expect, it } from "vitest";
import { calculateGrossWage, calculateWageSettlement } from "../laborMath";

describe("Labor wage & advance settlement math", () => {
  it("calculates gross wage and auto-deducts advance balance cleanly", () => {
    const gross = calculateGrossWage(3, 400); // 1,200 THB
    expect(gross).toBe(1200);

    const settlement = calculateWageSettlement(gross, 1000);
    expect(settlement.advanceDeducted).toBe(1000);
    expect(settlement.netPaid).toBe(200);
    expect(settlement.advanceRemainingAfter).toBe(0);
  });

  it("caps advance deduction at gross wage when advance exceeds wage", () => {
    const settlement = calculateWageSettlement(800, 1500);
    expect(settlement.advanceDeducted).toBe(800);
    expect(settlement.netPaid).toBe(0);
    expect(settlement.advanceRemainingAfter).toBe(700);
  });
});
