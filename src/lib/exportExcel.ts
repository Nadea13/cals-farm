import writeXlsxFile, { type Row } from "write-excel-file/browser";
import { isNotDeleted } from "@/db/repositories/meta";
import type { CalsFarmDB } from "@/db/schema";
import type { Plot } from "@/db/types";
import { formatThaiArea, sqWahToRaiDecimal } from "@/domain/area";
import { COST_CATEGORY_LABELS } from "@/domain/costing";
import { formatThaiDate } from "@/domain/thaiDate";

type CellValue = string | number;

function buildSheetRows(headers: readonly string[], rows: readonly (readonly CellValue[])[]): Row[] {
  const headerRow: Row = headers.map((h) => ({
    value: h,
    type: String,
    fontWeight: "bold",
  }));

  const dataRows: Row[] = rows.map((row) =>
    row.map((val) => (typeof val === "number" ? { value: val, type: Number } : { value: val, type: String }))
  );

  return [headerRow, ...dataRows];
}

export async function exportFarmToExcel(db: CalsFarmDB): Promise<void> {
  const [profile] = await db.farmProfile.toArray();
  const calMode = profile?.calendarMode ?? "BE";
  const plots = (await db.plots.toArray()).filter(isNotDeleted);
  const cycles = (await db.cycles.toArray()).filter(isNotDeleted);
  const transactions = (await db.transactions.toArray()).filter(isNotDeleted);
  const inventory = (await db.inventoryItems.toArray()).filter(isNotDeleted);
  const debts = (await db.debts.toArray()).filter(isNotDeleted);
  const workers = (await db.workers.toArray()).filter(isNotDeleted);
  const laborLogs = (await db.laborLogs.toArray()).filter(isNotDeleted);
  const harvestSales = (await db.harvestSales.toArray()).filter(isNotDeleted);

  const plotMap = new Map(plots.map((p) => [p.id, p.name]));
  const cycleMap = new Map(cycles.map((c) => [c.id, c.name]));
  const workerMap = new Map(workers.map((w) => [w.id, w.name]));

  const ownershipLabel = (p: Plot) => {
    const base =
      p.ownership === "owned"
        ? "ที่ดินตนเอง"
        : p.ownership === "rented"
        ? "เช่าที่ดิน"
        : p.ownership === "shared_worker"
        ? "แบ่งผลผลิตกับลูกจ้าง"
        : "แบ่งผลผลิตกับเจ้าของที่";
    return (p.ownership === "shared_profit" || p.ownership === "shared_worker") &&
      (p.sharePercent ?? 0) > 0
      ? `${base} (${p.sharePercent}%)`
      : base;
  };

  // 1. Plots
  const plotSheet = buildSheetRows(
    ["ชื่อแปลง", "ประเภท", "พื้นที่ (ไทย)", "พื้นที่ (ไร่)", "การถือครอง", "สถานะ"],
    plots.map((p) => [
      p.name,
      p.enterpriseType,
      formatThaiArea(p.areaSqWah),
      sqWahToRaiDecimal(p.areaSqWah),
      ownershipLabel(p),
      p.isActive ? "ใช้งาน" : "พักแปลง",
    ])
  );

  // 2. Transactions
  const txSheet = buildSheetRows(
    [
      "วันที่",
      "ประเภท",
      "หมวดหมู่",
      "รายการ",
      "จำนวนเงิน (บาท)",
      "แปลง",
      "รอบปลูก",
      "ช่องทาง",
      "กระทบกระแสเงินสด",
      "นับเป็นต้นทุนแปลง",
    ],
    [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((t) => [
        formatThaiDate(t.date, calMode, "numeric"),
        t.type === "income" ? "รายรับ" : "รายจ่าย",
        COST_CATEGORY_LABELS[t.category],
        t.title,
        t.amount,
        t.plotId ? (plotMap.get(t.plotId) ?? "-") : "ส่วนกลางฟาร์ม",
        t.cycleId ? (cycleMap.get(t.cycleId) ?? "-") : "-",
        t.paymentMethod,
        t.affectsCashflow ? "ใช่" : "ไม่ใช่",
        t.affectsPlotCost ? "ใช่" : "ไม่ใช่",
      ])
  );

  // 3. Inventory
  const invSheet = buildSheetRows(
    ["ชื่อสินค้า", "หมวดหมู่", "คงเหลือ", "หน่วย", "ต้นทุนเฉลี่ย/หน่วย", "มูลค่าคงคลัง (บาท)"],
    inventory.map((i) => [
      i.name,
      i.category,
      i.currentQty,
      i.baseUnit,
      i.avgUnitCost,
      Math.round(i.currentQty * i.avgUnitCost * 100) / 100,
    ])
  );

  // 4. Labor
  const laborSheet = buildSheetRows(
    ["วันที่", "คนงาน", "ประเภท", "รายละเอียดงาน", "ค่าแรงรวม (บาท)", "หักเบิกล่วงหน้า", "จ่ายสุทธิ", "สถานะ"],
    laborLogs.map((l) => [
      formatThaiDate(l.date, calMode, "numeric"),
      workerMap.get(l.workerId) ?? "-",
      l.logType,
      l.workDescription,
      l.grossWage,
      l.advanceDeducted,
      l.netPaid,
      l.paymentStatus === "paid" ? "จ่ายแล้ว" : "รอจ่าย",
    ])
  );

  // 5. Debts
  const debtSheet = buildSheetRows(
    ["เจ้าหนี้", "รายการ", "ประเภท", "เงินต้นเริ่มต้น", "เงินต้นคงเหลือ", "ดอกเบี้ย (%/ปี)", "สถานะ"],
    debts.map((d) => [
      d.creditorName,
      d.title,
      d.debtType,
      d.principalAmount,
      d.remainingPrincipal,
      d.annualInterestRate,
      d.status,
    ])
  );

  // 6. Harvest Sales
  const saleSheet = buildSheetRows(
    [
      "วันที่",
      "แปลง",
      "รอบปลูก",
      "ผู้รับซื้อ",
      "น้ำหนักสุทธิ (กก.)",
      "ราคา/กก.",
      "ยอดขายรวม",
      "ส่วนแบ่งผลผลิต (เจ้าของ/ลูกจ้าง)",
      "รายรับสุทธิฟาร์ม",
    ],
    harvestSales.map((s) => [
      formatThaiDate(s.date, calMode, "numeric"),
      plotMap.get(s.plotId) ?? "-",
      cycleMap.get(s.cycleId) ?? "-",
      s.buyerName,
      s.netWeightKg,
      s.pricePerKg,
      s.grossRevenue,
      s.landownerShareAmount,
      s.netFarmerRevenue,
    ])
  );

  const fileName = `cals-farm-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  await writeXlsxFile(
    [
      { sheet: "แปลงเพาะปลูก", data: plotSheet },
      { sheet: "รายรับรายจ่าย", data: txSheet },
      { sheet: "คลังสต็อก", data: invSheet },
      { sheet: "ค่าแรงคนงาน", data: laborSheet },
      { sheet: "หนี้สินเงินเชื่อ", data: debtSheet },
      { sheet: "ขายผลผลิต", data: saleSheet },
    ],
    {
      fontFamily: "IBM Plex Sans Thai",
      fontSize: 11,
    }
  ).toFile(fileName);
}

export async function exportTransactionsToCsv(db: CalsFarmDB): Promise<void> {
  const [profile] = await db.farmProfile.toArray();
  const calMode = profile?.calendarMode ?? "BE";
  const plots = (await db.plots.toArray()).filter(isNotDeleted);
  const plotMap = new Map(plots.map((p) => [p.id, p.name]));
  const txs = (await db.transactions.toArray()).filter(isNotDeleted);

  const header = ["วันที่", "ประเภท", "หมวดหมู่", "รายการ", "จำนวนเงิน", "แปลง", "วิธีจ่าย"];
  const rows = txs
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => [
      formatThaiDate(t.date, calMode, "numeric"),
      t.type === "income" ? "รายรับ" : "รายจ่าย",
      COST_CATEGORY_LABELS[t.category],
      `"${t.title.replaceAll('"', '""')}"`,
      String(t.amount),
      `"${t.plotId ? plotMap.get(t.plotId) ?? "-" : "ส่วนกลาง"}"`,
      t.paymentMethod,
    ]);

  // UTF-8 BOM for Thai compatibility in Microsoft Excel
  const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cals-farm-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
