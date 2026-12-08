import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  diffDays,
  formatThaiDate,
  formatThaiMonthYear,
  toBuddhistYear,
  toChristianYear,
} from "../thaiDate";

describe("Thai Buddhist Era date utilities", () => {
  it("converts CE and BE years accurately", () => {
    expect(toBuddhistYear(2026)).toBe(2569);
    expect(toChristianYear(2569)).toBe(2026);
  });

  it("formats ISO dates in BE and CE styles", () => {
    expect(formatThaiDate("2026-12-07", "BE", "short")).toBe("7 ธ.ค. 2569");
    expect(formatThaiDate("2026-12-07", "BE", "numeric")).toBe("07/12/2569");
    expect(formatThaiDate("2026-12-07", "BE", "long")).toBe("7 ธันวาคม 2569");
    expect(formatThaiDate("2026-12-07", "CE", "short")).toBe("7 ธ.ค. 2026");
  });

  it("formats Thai month and year headers", () => {
    expect(formatThaiMonthYear(2026, 12, "BE")).toBe("ธันวาคม พ.ศ. 2569");
    expect(formatThaiMonthYear(2026, 1, "CE")).toBe("มกราคม 2026");
  });

  it("adds days and calculates day differences safely", () => {
    expect(addDaysIso("2026-06-01", 120)).toBe("2026-09-29");
    expect(diffDays("2026-06-01", "2026-09-29")).toBe(120);
  });
});
