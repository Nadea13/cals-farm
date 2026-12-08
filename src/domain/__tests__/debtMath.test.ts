import { describe, expect, it } from "vitest";
import { calculateDebtRepayment, estimateAccruedInterest, isDebtDueSoon } from "../debtMath";

describe("Debt & BAAC loan math", () => {
  it("estimates simple daily accrued interest", () => {
    // 100,000 THB @ 7.3% for 365 days = 7,300 THB
    const interest = estimateAccruedInterest(100000, 7.3, "2026-01-01", "2027-01-01");
    expect(interest).toBe(7300);
    expect(estimateAccruedInterest(14500, 0, "2026-01-01", "2026-12-01")).toBe(0);
  });

  it("splits repayment and transitions debt status cleanly", () => {
    const partial = calculateDebtRepayment(14500, 5000, 0);
    expect(partial.remainingPrincipalAfter).toBe(9500);
    expect(partial.newStatus).toBe("partial");

    const paid = calculateDebtRepayment(9500, 10000, 250);
    expect(paid.principalPaid).toBe(9500);
    expect(paid.totalPaid).toBe(9750);
    expect(paid.remainingPrincipalAfter).toBe(0);
    expect(paid.newStatus).toBe("paid");
  });

  it("detects upcoming or overdue debts", () => {
    expect(
      isDebtDueSoon(
        {
          id: "d1",
          createdAt: "",
          updatedAt: "",
          syncStatus: "local_only",
          creditorName: "ร้าน",
          debtType: "ag_shop_credit",
          title: "ปุ๋ย",
          principalAmount: 1000,
          remainingPrincipal: 1000,
          annualInterestRate: 0,
          startDate: "2026-10-01",
          dueDate: "2026-12-15",
          status: "open",
        },
        "2026-12-07",
        14
      )
    ).toBe(true);
  });
});
