import { roundBaht } from "./money";

export interface WeightedAvgResult {
  newQty: number;
  newAvgUnitCost: number;
  totalPurchaseCost: number;
}

/**
 * Weighted Moving Average formula:
 * NewAvgCost = ((OldQty * OldAvgCost) + (AddedQty * UnitPrice)) / (OldQty + AddedQty)
 */
export function calculateWeightedAvgCost(
  oldQty: number,
  oldAvgCost: number,
  addedQty: number,
  unitPrice: number
): WeightedAvgResult {
  const safeOldQty = Math.max(0, oldQty);
  const safeOldAvg = Math.max(0, oldAvgCost);
  const safeAdded = Math.max(0, addedQty);
  const safePrice = Math.max(0, unitPrice);

  const totalPurchaseCost = roundBaht(safeAdded * safePrice);
  const newQty = roundBaht(safeOldQty + safeAdded);

  if (newQty <= 0) {
    return { newQty: 0, newAvgUnitCost: 0, totalPurchaseCost: 0 };
  }

  const totalValue = safeOldQty * safeOldAvg + safeAdded * safePrice;
  const newAvgUnitCost = Math.round((totalValue / newQty) * 10000) / 10000;

  return {
    newQty,
    newAvgUnitCost,
    totalPurchaseCost,
  };
}

export interface StockIssueCalculation {
  issueQty: number;
  unitCost: number;
  issueCost: number;
  remainingQtyAfter: number;
  hasShortage: boolean;
  shortageQty: number;
}

export function calculateStockIssue(
  currentQty: number,
  avgUnitCost: number,
  requestedIssueQty: number
): StockIssueCalculation {
  const safeCurrent = Math.max(0, currentQty);
  const safeIssue = Math.max(0, requestedIssueQty);
  const safeCost = Math.max(0, avgUnitCost);

  const hasShortage = safeIssue > safeCurrent;
  const shortageQty = hasShortage ? roundBaht(safeIssue - safeCurrent) : 0;
  const remainingQtyAfter = hasShortage ? 0 : roundBaht(safeCurrent - safeIssue);
  const issueCost = roundBaht(safeIssue * safeCost);

  return {
    issueQty: safeIssue,
    unitCost: safeCost,
    issueCost,
    remainingQtyAfter,
    hasShortage,
    shortageQty,
  };
}
