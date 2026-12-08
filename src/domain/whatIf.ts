import { roundBaht } from "./money";

export interface WhatIfInput {
  baseCost: number;
  baseYieldKg: number;
  basePricePerKg: number;
  priceDeltaPercent: number; // -50 to +50
  yieldDeltaPercent: number; // -50 to +50
  extraCost: number;
}

export interface WhatIfResult {
  simulatedCost: number;
  simulatedYieldKg: number;
  simulatedPricePerKg: number;
  simulatedRevenue: number;
  simulatedProfit: number;
  roiPercent: number | null;
  breakevenPricePerKg: number | null;
  safetyMarginPercent: number | null;
}

export function simulateWhatIf(input: WhatIfInput): WhatIfResult {
  const simulatedCost = roundBaht(Math.max(0, input.baseCost + input.extraCost));
  const simulatedYieldKg = roundBaht(
    Math.max(0, input.baseYieldKg * (1 + input.yieldDeltaPercent / 100))
  );
  const simulatedPricePerKg = roundBaht(
    Math.max(0, input.basePricePerKg * (1 + input.priceDeltaPercent / 100))
  );

  const simulatedRevenue = roundBaht(simulatedYieldKg * simulatedPricePerKg);
  const simulatedProfit = roundBaht(simulatedRevenue - simulatedCost);
  const roiPercent = simulatedCost > 0 ? roundBaht((simulatedProfit / simulatedCost) * 100) : null;
  const breakevenPricePerKg =
    simulatedYieldKg > 0 ? roundBaht(simulatedCost / simulatedYieldKg) : null;

  // Margin of safety above breakeven price (%)
  const safetyMarginPercent =
    breakevenPricePerKg !== null && simulatedPricePerKg > 0
      ? roundBaht(((simulatedPricePerKg - breakevenPricePerKg) / simulatedPricePerKg) * 100)
      : null;

  return {
    simulatedCost,
    simulatedYieldKg,
    simulatedPricePerKg,
    simulatedRevenue,
    simulatedProfit,
    roiPercent,
    breakevenPricePerKg,
    safetyMarginPercent,
  };
}

export interface SensitivityPoint {
  priceDeltaLabel: string;
  pricePerKg: number;
  profit: number;
  zeroLine: number;
}

export function generatePriceSensitivitySeries(input: WhatIfInput): SensitivityPoint[] {
  const deltas = [-40, -30, -20, -10, 0, 10, 20, 30, 40];
  return deltas.map((delta) => {
    const res = simulateWhatIf({ ...input, priceDeltaPercent: delta });
    return {
      priceDeltaLabel: `${delta > 0 ? "+" : ""}${delta}%`,
      pricePerKg: res.simulatedPricePerKg,
      profit: res.simulatedProfit,
      zeroLine: 0,
    };
  });
}
