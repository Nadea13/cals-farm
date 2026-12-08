import type { CalsFarmDB } from "./schema";
import { clearAllTables } from "./seedDemo";
import type {
  Activity,
  Cycle,
  Debt,
  DebtPayment,
  FarmProfile,
  HarvestSale,
  InventoryItem,
  InventoryMovement,
  LaborLog,
  MarketPriceLog,
  Plot,
  QuickPreset,
  Transaction,
  Worker,
} from "./types";

export const BACKUP_SCHEMA_VERSION = 1;

export interface CalsFarmBackupPayload {
  app: "CalsFarm" | "RaiKhum";
  schemaVersion: number;
  exportedAt: string;
  data: {
    farmProfile: FarmProfile[];
    plots: Plot[];
    cycles: Cycle[];
    inventoryItems: InventoryItem[];
    inventoryMovements: InventoryMovement[];
    transactions: Transaction[];
    debts: Debt[];
    debtPayments: DebtPayment[];
    workers: Worker[];
    laborLogs: LaborLog[];
    harvestSales: HarvestSale[];
    activities: Activity[];
    marketPriceLogs: MarketPriceLog[];
    quickPresets: QuickPreset[];
  };
}

export async function exportFullBackupPayload(db: CalsFarmDB): Promise<CalsFarmBackupPayload> {
  const [
    farmProfile,
    plots,
    cycles,
    inventoryItems,
    inventoryMovements,
    transactions,
    debts,
    debtPayments,
    workers,
    laborLogs,
    harvestSales,
    activities,
    marketPriceLogs,
    quickPresets,
  ] = await Promise.all([
    db.farmProfile.toArray(),
    db.plots.toArray(),
    db.cycles.toArray(),
    db.inventoryItems.toArray(),
    db.inventoryMovements.toArray(),
    db.transactions.toArray(),
    db.debts.toArray(),
    db.debtPayments.toArray(),
    db.workers.toArray(),
    db.laborLogs.toArray(),
    db.harvestSales.toArray(),
    db.activities.toArray(),
    db.marketPriceLogs.toArray(),
    db.quickPresets.toArray(),
  ]);

  return {
    app: "CalsFarm",
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      farmProfile,
      plots,
      cycles,
      inventoryItems,
      inventoryMovements,
      transactions,
      debts,
      debtPayments,
      workers,
      laborLogs,
      harvestSales,
      activities,
      marketPriceLogs,
      quickPresets,
    },
  };
}

export async function exportFullBackupJson(db: CalsFarmDB): Promise<string> {
  const payload = await exportFullBackupPayload(db);
  return JSON.stringify(payload, null, 2);
}

export function validateBackupPayload(raw: unknown): CalsFarmBackupPayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("ไฟล์สำรองข้อมูลไม่ถูกต้อง (ไม่ใช่ JSON Object)");
  }
  const obj = raw as Partial<CalsFarmBackupPayload>;
  if ((obj.app !== "CalsFarm" && obj.app !== "RaiKhum") || typeof obj.schemaVersion !== "number") {
    throw new Error("ไฟล์นี้ไม่ใช่ไฟล์สำรองข้อมูลของแอป Cals Farm");
  }
  if (obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new Error(`ไฟล์สำรองเวอร์ชัน ${obj.schemaVersion} ใหม่กว่าแอปปัจจุบัน`);
  }
  if (!obj.data || typeof obj.data !== "object" || !Array.isArray(obj.data.plots)) {
    throw new Error("โครงสร้างข้อมูลภายในไฟล์สำรองไม่ครบถ้วน");
  }
  return obj as CalsFarmBackupPayload;
}

export async function importFullBackupJson(db: CalsFarmDB, jsonText: string): Promise<{
  plotsCount: number;
  transactionsCount: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("อ่านไฟล์ JSON ไม่สำเร็จ (รูปแบบไฟล์เสียหาย)");
  }

  const payload = validateBackupPayload(parsed);
  const d = payload.data;

  await clearAllTables(db);
  await db.transaction(
    "rw",
    [
      db.farmProfile,
      db.plots,
      db.cycles,
      db.inventoryItems,
      db.inventoryMovements,
      db.transactions,
      db.debts,
      db.debtPayments,
      db.workers,
      db.laborLogs,
      db.harvestSales,
      db.activities,
      db.marketPriceLogs,
      db.quickPresets,
    ],
    async () => {
      if (d.farmProfile?.length) await db.farmProfile.bulkPut(d.farmProfile);
      if (d.plots?.length) await db.plots.bulkPut(d.plots);
      if (d.cycles?.length) await db.cycles.bulkPut(d.cycles);
      if (d.inventoryItems?.length) await db.inventoryItems.bulkPut(d.inventoryItems);
      if (d.inventoryMovements?.length) await db.inventoryMovements.bulkPut(d.inventoryMovements);
      if (d.transactions?.length) await db.transactions.bulkPut(d.transactions);
      if (d.debts?.length) await db.debts.bulkPut(d.debts);
      if (d.debtPayments?.length) await db.debtPayments.bulkPut(d.debtPayments);
      if (d.workers?.length) await db.workers.bulkPut(d.workers);
      if (d.laborLogs?.length) await db.laborLogs.bulkPut(d.laborLogs);
      if (d.harvestSales?.length) await db.harvestSales.bulkPut(d.harvestSales);
      if (d.activities?.length) await db.activities.bulkPut(d.activities);
      if (d.marketPriceLogs?.length) await db.marketPriceLogs.bulkPut(d.marketPriceLogs);
      if (d.quickPresets?.length) await db.quickPresets.bulkPut(d.quickPresets);
    }
  );

  return {
    plotsCount: d.plots?.length ?? 0,
    transactionsCount: d.transactions?.length ?? 0,
  };
}
