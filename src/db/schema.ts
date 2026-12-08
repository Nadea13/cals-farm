import Dexie, { type Table } from "dexie";
import type {
  Activity,
  Attachment,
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
  WeatherCache,
  Worker,
} from "./types";

export class CalsFarmDB extends Dexie {
  farmProfile!: Table<FarmProfile, string>;
  plots!: Table<Plot, string>;
  cycles!: Table<Cycle, string>;
  inventoryItems!: Table<InventoryItem, string>;
  inventoryMovements!: Table<InventoryMovement, string>;
  transactions!: Table<Transaction, string>;
  debts!: Table<Debt, string>;
  debtPayments!: Table<DebtPayment, string>;
  workers!: Table<Worker, string>;
  laborLogs!: Table<LaborLog, string>;
  harvestSales!: Table<HarvestSale, string>;
  activities!: Table<Activity, string>;
  marketPriceLogs!: Table<MarketPriceLog, string>;
  attachments!: Table<Attachment, string>;
  quickPresets!: Table<QuickPreset, string>;
  weatherCache!: Table<WeatherCache, string>;

  constructor(name = "CalsFarmDB") {
    super(name);
    this.version(1).stores({
      farmProfile: "id, updatedAt",
      plots: "id, enterpriseType, isActive, deletedAt",
      cycles: "id, plotId, cycleKind, status, startDate, deletedAt",
      inventoryItems: "id, category, name, deletedAt",
      inventoryMovements: "id, itemId, type, date, plotId, cycleId, deletedAt",
      transactions:
        "id, date, type, ledgerScope, category, plotId, cycleId, paymentMethod, affectsCashflow, affectsPlotCost, deletedAt",
      debts: "id, debtType, status, dueDate, dueAfterCycleId, deletedAt",
      debtPayments: "id, debtId, date, deletedAt",
      workers: "id, isActive, deletedAt",
      laborLogs: "id, workerId, date, logType, plotId, cycleId, paymentStatus, deletedAt",
      harvestSales: "id, date, plotId, cycleId, deletedAt",
      activities: "id, plotId, cycleId, plannedDate, status, activityType, deletedAt",
      marketPriceLogs: "id, cropName, recordedDate, deletedAt",
      attachments: "id, createdAt, deletedAt",
      quickPresets: "id, category, deletedAt",
      weatherCache: "id, fetchedAt",
    });
  }
}

export function createDatabase(name = "CalsFarmDB"): CalsFarmDB {
  return new CalsFarmDB(name);
}

let singletonDb: CalsFarmDB | null = null;

export function getDb(): CalsFarmDB {
  if (!singletonDb) {
    singletonDb = createDatabase("CalsFarmDB");
  }
  return singletonDb;
}

export const db = typeof indexedDB !== "undefined" ? getDb() : (null as unknown as CalsFarmDB);
