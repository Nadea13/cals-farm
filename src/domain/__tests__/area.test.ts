import { describe, expect, it } from "vitest";
import {
  formatThaiArea,
  raiDecimalToSqWah,
  raiNganWahToSqWah,
  sqMetersToSqWah,
  sqWahToAcres,
  sqWahToHectares,
  sqWahToRaiDecimal,
  sqWahToRaiNganWah,
  sqWahToSqMeters,
} from "../area";

describe("Thai area utilities", () => {
  it("converts rai-ngan-sqWah to canonical integer sqWah", () => {
    expect(raiNganWahToSqWah({ rai: 1, ngan: 0, sqWah: 0 })).toBe(400);
    expect(raiNganWahToSqWah({ rai: 2, ngan: 3, sqWah: 50 })).toBe(1150);
    expect(raiNganWahToSqWah({ rai: 0, ngan: 5, sqWah: 120 })).toBe(620);
  });

  it("normalizes sqWah back to rai-ngan-sqWah with carry-over", () => {
    expect(sqWahToRaiNganWah(1150)).toEqual({ rai: 2, ngan: 3, sqWah: 50 });
    expect(sqWahToRaiNganWah(400)).toEqual({ rai: 1, ngan: 0, sqWah: 0 });
    expect(sqWahToRaiNganWah(0)).toEqual({ rai: 0, ngan: 0, sqWah: 0 });
  });

  it("converts accurately across sqMeters, rai decimal, hectares, and acres", () => {
    expect(sqWahToRaiDecimal(1150)).toBe(2.875);
    expect(raiDecimalToSqWah(2.875)).toBe(1150);
    expect(sqWahToSqMeters(400)).toBe(1600);
    expect(sqMetersToSqWah(1600)).toBe(400);
    expect(sqWahToHectares(2500)).toBe(1); // 10,000 sq.m = 1 ha
    expect(sqWahToAcres(400)).toBeCloseTo(0.3954, 4);
  });

  it("formats Thai area string clearly", () => {
    expect(formatThaiArea(1150)).toBe("2 ไร่ 3 งาน 50 ตร.ว.");
    expect(formatThaiArea(4000)).toBe("10 ไร่");
    expect(formatThaiArea(0)).toBe("0 ตร.ว.");
  });
});
