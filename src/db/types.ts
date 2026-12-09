import type { GeoPoint } from "@/domain/geoArea";

export type SyncStatus = "local_only" | "pending_sync" | "synced";

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  syncStatus: SyncStatus;
}

export type OverheadAllocationMethod = "area" | "equal" | "none";

export interface FarmProfile extends BaseEntity {
  farmName: string;
  ownerName: string;
  province: string;
  district?: string;
  latitude: number;
  longitude: number;
  isDemo: boolean;
  largeTextMode: boolean;
  themeMode?: "light" | "dark";
  calendarMode: "BE" | "CE";
  overheadAllocationMethod: OverheadAllocationMethod;
  defaultLaborDailyRate: number;
}

export type EnterpriseType = "annual_crop" | "perennial" | "mixed" | "livestock" | "aquaculture";
export type LandOwnership = "owned" | "rented" | "shared_profit" | "shared_worker";

export interface Plot extends BaseEntity {
  name: string;
  enterpriseType: EnterpriseType;
  areaSqWah: number;
  boundaryPoints?: GeoPoint[];
  ownership: LandOwnership;
  annualRentBaht?: number;
  sharePercent?: number;
  soilType?: string;
  waterSource?: string;
  notes?: string;
  isActive: boolean;
}

export type CropCategory = "rice" | "field_crop" | "orchard" | "vegetable" | "rubber_palm" | "other";
export type CycleKind = "crop_cycle" | "perennial_season";
export type CycleStatus = "planning" | "active" | "harvesting" | "closed";

export interface ProfitShareRule {
  enabled: boolean;
  landownerPercent: number;
  farmerPercent: number;
  shareBasis: "gross_revenue" | "net_after_direct_cost";
  shareWith?: "landowner" | "worker";
  partnerName?: string;
}

export interface Cycle extends BaseEntity {
  plotId: string;
  name: string;
  cropCategory: CropCategory;
  cropName: string;
  cycleKind: CycleKind;
  isEstablishmentPhase: boolean;
  startDate: string;
  expectedEndDate?: string;
  actualEndDate?: string;
  targetYieldKg: number;
  targetPricePerKg: number;
  status: CycleStatus;
  profitShareRule?: ProfitShareRule;
  notes?: string;
}

export type InventoryCategory = "fertilizer" | "chemical" | "seed" | "fuel_oil" | "packaging" | "other";
export type InventoryBaseUnit = "kg" | "liter" | "gram" | "ml" | "sack" | "bottle" | "unit";

export interface InventoryItem extends BaseEntity {
  name: string;
  category: InventoryCategory;
  baseUnit: InventoryBaseUnit;
  packSizeLabel?: string;
  packSizeInBaseUnit: number;
  currentQty: number;
  avgUnitCost: number;
  reorderLevel: number;
  npkFormula?: string;
}

export type MovementType = "purchase" | "usage" | "adjustment";

export interface InventoryMovement extends BaseEntity {
  itemId: string;
  type: MovementType;
  date: string;
  qtyDelta: number;
  unitCost: number;
  totalCost: number;
  plotId?: string | null;
  cycleId?: string | null;
  transactionId?: string | null;
  supplierDebtId?: string | null;
  activityId?: string | null;
  notes?: string;
}

export type TransactionType = "expense" | "income";
export type LedgerScope =
  | "plot_direct"
  | "farm_overhead"
  | "inventory_purchase"
  | "debt_repayment"
  | "labor_advance";
export type PaymentMethod = "cash" | "transfer" | "credit_shop" | "baac_credit" | "stock_issue";
export type CostCategory =
  | "seed_seedling"
  | "fertilizer"
  | "pesticide_herbicide"
  | "fuel_energy"
  | "labor_wage"
  | "contractor_service"
  | "water_electricity"
  | "land_rent"
  | "equipment_repair"
  | "transport_broker"
  | "interest_fee"
  | "harvest_sale"
  | "other";

export interface Transaction extends BaseEntity {
  date: string;
  type: TransactionType;
  ledgerScope: LedgerScope;
  category: CostCategory;
  title: string;
  amount: number;
  plotId?: string | null;
  cycleId?: string | null;
  paymentMethod: PaymentMethod;
  affectsCashflow: boolean;
  affectsPlotCost: boolean;
  debtId?: string | null;
  inventoryMovementId?: string | null;
  laborLogId?: string | null;
  harvestSaleId?: string | null;
  attachmentIds: string[];
  notes?: string;
}

export type DebtType = "ag_shop_credit" | "baac_loan" | "cooperative" | "personal_credit";
export type DebtStatus = "open" | "partial" | "paid";

export interface Debt extends BaseEntity {
  creditorName: string;
  debtType: DebtType;
  title: string;
  principalAmount: number;
  remainingPrincipal: number;
  annualInterestRate: number;
  startDate: string;
  dueDate?: string | null;
  dueAfterCycleId?: string | null;
  status: DebtStatus;
  notes?: string;
}

export interface DebtPayment extends BaseEntity {
  debtId: string;
  date: string;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  paymentMethod: "cash" | "transfer";
  transactionId: string;
  notes?: string;
}

export type WageType = "daily" | "contract_rai" | "contract_piece";

export interface Worker extends BaseEntity {
  name: string;
  nickname?: string;
  phone?: string;
  defaultWageType: WageType;
  defaultRate: number;
  currentAdvanceBalance: number;
  isActive: boolean;
}

export type LaborLogType = "daily" | "contract_rai" | "contract_piece" | "advance" | "settlement";

export interface LaborLog extends BaseEntity {
  workerId: string;
  date: string;
  logType: LaborLogType;
  plotId?: string | null;
  cycleId?: string | null;
  workDescription: string;
  quantity: number;
  rate: number;
  grossWage: number;
  advanceDeducted: number;
  netPaid: number;
  paymentStatus: "unpaid" | "paid";
  transactionId?: string | null;
}

export type WeightUnit = "kg" | "ton" | "kwian";

export interface HarvestSale extends BaseEntity {
  date: string;
  plotId: string;
  cycleId: string;
  buyerName: string;
  gradeOrVariety: string;
  grossWeightKg: number;
  moistureOrTareDeductionKg: number;
  netWeightKg: number;
  pricePerKg: number;
  grossRevenue: number;
  transportCost: number;
  brokerFee: number;
  otherDeduction: number;
  landownerShareAmount: number;
  shareRecipient?: "landowner" | "worker";
  netFarmerRevenue: number;
  paymentReceived: "cash" | "transfer" | "pending";
  transactionId?: string | null;
  attachmentIds: string[];
  notes?: string;
}

export type ActivityType =
  | "land_prep"
  | "planting"
  | "fertilizing"
  | "spraying"
  | "watering"
  | "weeding"
  | "pruning"
  | "harvesting"
  | "inspection";
export type ActivityStatus = "planned" | "done" | "skipped";

export interface Activity extends BaseEntity {
  plotId: string;
  cycleId: string;
  title: string;
  activityType: ActivityType;
  plannedDate: string;
  completedDate?: string | null;
  status: ActivityStatus;
  linkedInventoryItemId?: string | null;
  linkedQtyUsed?: number | null;
  estimatedCost?: number;
  actualTransactionId?: string | null;
  attachmentIds: string[];
  notes?: string;
}

export interface MarketPriceLog extends BaseEntity {
  cropName: string;
  grade: string;
  sourceName: string;
  pricePerKg: number;
  recordedDate: string;
}

export interface Attachment extends BaseEntity {
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
  sizeBytes: number;
  blob: Blob;
  caption?: string;
}

export interface QuickPreset extends BaseEntity {
  label: string;
  category: CostCategory;
  defaultAmount: number;
  defaultPaymentMethod: PaymentMethod;
  defaultPlotId?: string | null;
}

export interface WeatherCache {
  id: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  currentJson?: string;
  dailyJson: string;
  hourlyJson: string;
}
