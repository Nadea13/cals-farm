import { roundBaht } from "./money";

export function calculateGrossWage(quantity: number, rate: number): number {
  return roundBaht(Math.max(0, quantity) * Math.max(0, rate));
}

export interface SettlementCalculation {
  grossWage: number;
  advanceBefore: number;
  advanceDeducted: number;
  netPaid: number;
  advanceRemainingAfter: number;
}

/**
 * Settle worker wages while automatically deducting up to the worker's advance balance.
 */
export function calculateWageSettlement(
  grossWage: number,
  currentAdvanceBalance: number,
  overrideDeductAmount?: number
): SettlementCalculation {
  const safeGross = roundBaht(Math.max(0, grossWage));
  const safeAdvance = roundBaht(Math.max(0, currentAdvanceBalance));

  const maxDeductible = Math.min(safeGross, safeAdvance);
  const advanceDeducted =
    overrideDeductAmount !== undefined
      ? roundBaht(Math.min(maxDeductible, Math.max(0, overrideDeductAmount)))
      : maxDeductible;

  const netPaid = roundBaht(safeGross - advanceDeducted);
  const advanceRemainingAfter = roundBaht(safeAdvance - advanceDeducted);

  return {
    grossWage: safeGross,
    advanceBefore: safeAdvance,
    advanceDeducted,
    netPaid,
    advanceRemainingAfter,
  };
}
