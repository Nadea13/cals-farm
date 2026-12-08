/**
 * Round to nearest Thai satang (2 decimal places) avoiding binary float drift.
 */
export function roundBaht(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatBaht(value: number, showDecimal = false): string {
  const safe = roundBaht(value);
  return safe.toLocaleString("th-TH", {
    minimumFractionDigits: showDecimal ? 2 : 0,
    maximumFractionDigits: showDecimal ? 2 : 2,
  });
}

/**
 * Distribute `totalAmount` proportionally across weighted targets using the Largest Remainder Method
 * in integer satang so the sum of distributed amounts equals `roundBaht(totalAmount)` exactly.
 */
export function distributeProportional(
  totalAmount: number,
  weights: { id: string; weight: number }[]
): Record<string, number> {
  const result: Record<string, number> = {};
  if (weights.length === 0) return result;

  const valid = weights.map((w) => ({
    id: w.id,
    weight: Number.isFinite(w.weight) && w.weight > 0 ? w.weight : 0,
  }));

  const totalWeight = valid.reduce((sum, item) => sum + item.weight, 0);
  const totalSatang = Math.round(roundBaht(totalAmount) * 100);

  if (totalWeight <= 0 || totalSatang === 0) {
    for (const item of valid) {
      result[item.id] = 0;
    }
    return result;
  }

  const sign = totalSatang < 0 ? -1 : 1;
  const absTotalSatang = Math.abs(totalSatang);

  const allocations = valid.map((item, idx) => {
    const exact = (absTotalSatang * item.weight) / totalWeight;
    const floored = Math.floor(exact);
    return {
      id: item.id,
      weight: item.weight,
      idx,
      satang: floored,
      remainder: exact - floored,
    };
  });

  let remaining = absTotalSatang - allocations.reduce((s, a) => s + a.satang, 0);

  const sortedByRemainder = [...allocations].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.idx - b.idx;
  });

  for (let i = 0; i < sortedByRemainder.length && remaining > 0; i++) {
    if (sortedByRemainder[i].weight > 0) {
      sortedByRemainder[i].satang += 1;
      remaining -= 1;
    }
  }

  for (const alloc of allocations) {
    result[alloc.id] = (sign * alloc.satang) / 100;
  }

  return result;
}
