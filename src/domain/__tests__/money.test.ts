import { describe, expect, it } from "vitest";
import { distributeProportional, formatBaht, roundBaht } from "../money";

describe("Money & proportional distribution utilities", () => {
  it("rounds floating-point edge values accurately to satang", () => {
    expect(roundBaht(10.005)).toBe(10.01);
    expect(roundBaht(0.1 + 0.2)).toBe(0.3);
    expect(formatBaht(12500.5, true)).toBe("12,500.50");
  });

  it("distributes totals proportionally so satang sum strictly matches input", () => {
    const shares = distributeProportional(100, [
      { id: "a", weight: 1 },
      { id: "b", weight: 1 },
      { id: "c", weight: 1 },
    ]);
    const total = roundBaht(shares.a + shares.b + shares.c);
    expect(total).toBe(100);
    expect(shares.a).toBe(33.34);
    expect(shares.b).toBe(33.33);
    expect(shares.c).toBe(33.33);
  });

  it("handles zero weights safely", () => {
    expect(distributeProportional(500, [{ id: "a", weight: 0 }])).toEqual({ a: 0 });
  });
});
