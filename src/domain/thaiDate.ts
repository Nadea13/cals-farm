const THAI_MONTHS_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

const THAI_MONTHS_LONG = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

export type CalendarMode = "BE" | "CE";
export type ThaiDateStyle = "short" | "long" | "numeric";

export function toBuddhistYear(ceYear: number): number {
  return ceYear + 543;
}

export function toChristianYear(beYear: number): number {
  return beYear - 543;
}

export function parseIsoDateParts(isoDate: string): { year: number; month: number; day: number } | null {
  if (!isoDate) return null;
  const datePart = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatThaiDate(
  isoDate: string,
  mode: CalendarMode = "BE",
  style: ThaiDateStyle = "short"
): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate || "-";
  const displayYear = mode === "BE" ? toBuddhistYear(parts.year) : parts.year;

  if (style === "numeric") {
    const dd = String(parts.day).padStart(2, "0");
    const mm = String(parts.month).padStart(2, "0");
    return `${dd}/${mm}/${displayYear}`;
  }

  const monthLabel =
    style === "long" ? THAI_MONTHS_LONG[parts.month - 1] : THAI_MONTHS_SHORT[parts.month - 1];
  return `${parts.day} ${monthLabel} ${displayYear}`;
}

export function formatThaiMonthYear(year: number, month1To12: number, mode: CalendarMode = "BE"): string {
  const monthLabel = THAI_MONTHS_LONG[Math.max(0, Math.min(11, month1To12 - 1))];
  const displayYear = mode === "BE" ? toBuddhistYear(year) : year;
  return `${monthLabel} ${mode === "BE" ? "พ.ศ. " : ""}${displayYear}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseIsoDateParts(fromIso);
  const b = parseIsoDateParts(toIso);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86400000);
}
