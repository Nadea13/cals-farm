export const SQWAH_PER_RAI = 400;
export const SQWAH_PER_NGAN = 100;
export const SQM_PER_SQWAH = 4;
export const SQM_PER_RAI = 1600;
export const SQM_PER_HECTARE = 10000;
export const SQM_PER_ACRE = 4046.8564224;

export interface RaiNganWah {
  rai: number;
  ngan: number;
  sqWah: number;
}

/**
 * Convert Rai - Ngan - SqWah into canonical integer SqWah (1 ไร่ = 400 ตร.ว., 1 งาน = 100 ตร.ว.).
 */
export function raiNganWahToSqWah(input: RaiNganWah): number {
  const rai = Number.isFinite(input.rai) ? Math.max(0, input.rai) : 0;
  const ngan = Number.isFinite(input.ngan) ? Math.max(0, input.ngan) : 0;
  const sqWah = Number.isFinite(input.sqWah) ? Math.max(0, input.sqWah) : 0;
  return Math.round(rai * SQWAH_PER_RAI + ngan * SQWAH_PER_NGAN + sqWah);
}

/**
 * Normalize integer SqWah back to { rai, ngan, sqWah } with automatic carry-over.
 */
export function sqWahToRaiNganWah(totalSqWah: number): RaiNganWah {
  const safeTotal = Math.max(0, Math.round(Number.isFinite(totalSqWah) ? totalSqWah : 0));
  const rai = Math.floor(safeTotal / SQWAH_PER_RAI);
  const remAfterRai = safeTotal % SQWAH_PER_RAI;
  const ngan = Math.floor(remAfterRai / SQWAH_PER_NGAN);
  const sqWah = remAfterRai % SQWAH_PER_NGAN;
  return { rai, ngan, sqWah };
}

export function sqWahToRaiDecimal(totalSqWah: number): number {
  const safeTotal = Math.max(0, Number.isFinite(totalSqWah) ? totalSqWah : 0);
  return Number((safeTotal / SQWAH_PER_RAI).toFixed(4));
}

export function raiDecimalToSqWah(raiDecimal: number): number {
  const safe = Math.max(0, Number.isFinite(raiDecimal) ? raiDecimal : 0);
  return Math.round(safe * SQWAH_PER_RAI);
}

export function sqWahToSqMeters(totalSqWah: number): number {
  const safeTotal = Math.max(0, Number.isFinite(totalSqWah) ? totalSqWah : 0);
  return Math.round(safeTotal * SQM_PER_SQWAH * 100) / 100;
}

export function sqMetersToSqWah(sqMeters: number): number {
  const safe = Math.max(0, Number.isFinite(sqMeters) ? sqMeters : 0);
  return Math.round(safe / SQM_PER_SQWAH);
}

export function sqWahToHectares(totalSqWah: number): number {
  return Number((sqWahToSqMeters(totalSqWah) / SQM_PER_HECTARE).toFixed(4));
}

export function sqWahToAcres(totalSqWah: number): number {
  return Number((sqWahToSqMeters(totalSqWah) / SQM_PER_ACRE).toFixed(4));
}

export function formatThaiArea(totalSqWah: number): string {
  const { rai, ngan, sqWah } = sqWahToRaiNganWah(totalSqWah);
  const parts: string[] = [];
  if (rai > 0) parts.push(`${rai.toLocaleString("th-TH")} ไร่`);
  if (ngan > 0) parts.push(`${ngan} งาน`);
  if (sqWah > 0 || parts.length === 0) parts.push(`${sqWah} ตร.ว.`);
  return parts.join(" ");
}
