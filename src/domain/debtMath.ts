import type { Debt, DebtStatus } from "@/db/types";
import { roundBaht } from "./money";
import { diffDays } from "./thaiDate";

export function estimateAccruedInterest(
  remainingPrincipal: number,
  annualInterestRate: number,
  startDateIso: string,
  asOfDateIso: string
): number {
  if (remainingPrincipal <= 0 || annualInterestRate <= 0) return 0;
  const days = Math.max(0, diffDays(startDateIso, asOfDateIso));
  return roundBaht(remainingPrincipal * (annualInterestRate / 100) * (days / 365));
}

export interface RepaymentResult {
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  remainingPrincipalAfter: number;
  newStatus: DebtStatus;
}

export function calculateDebtRepayment(
  remainingPrincipal: number,
  principalPaid: number,
  interestPaid: number
): RepaymentResult {
  const safeRem = Math.max(0, roundBaht(remainingPrincipal));
  const safePrincipalPaid = Math.min(safeRem, Math.max(0, roundBaht(principalPaid)));
  const safeInterestPaid = Math.max(0, roundBaht(interestPaid));
  const remainingPrincipalAfter = roundBaht(safeRem - safePrincipalPaid);

  let newStatus: DebtStatus = "open";
  if (remainingPrincipalAfter <= 0) {
    newStatus = "paid";
  } else if (safePrincipalPaid > 0) {
    newStatus = "partial";
  }

  return {
    principalPaid: safePrincipalPaid,
    interestPaid: safeInterestPaid,
    totalPaid: roundBaht(safePrincipalPaid + safeInterestPaid),
    remainingPrincipalAfter,
    newStatus,
  };
}

export function isDebtDueSoon(debt: Debt, todayIso: string, withinDays = 14): boolean {
  if (debt.deletedAt || debt.status === "paid" || !debt.dueDate) return false;
  const daysUntilDue = diffDays(todayIso, debt.dueDate);
  return daysUntilDue <= withinDays;
}
