import type { GeoPoint } from "@/domain/geoArea";
import { DEFAULT_THAI_PROVINCE } from "@/domain/thaiCropBenchmarks";
import { createMeta } from "./repositories/meta";
import type { CalsFarmDB } from "./schema";
import type {
  Activity,
  Cycle,
  Debt,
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

export const DEMO_PLOT_BOUNDARIES: Record<string, GeoPoint[]> = {
  "plot-rice": [
    { lat: 14.47555, lng: 100.11620 },
    { lat: 14.47555, lng: 100.11778 },
    { lat: 14.47452, lng: 100.11778 },
    { lat: 14.47452, lng: 100.11620 },
  ],
  "plot-durian": [
    { lat: 14.47555, lng: 100.11786 },
    { lat: 14.47555, lng: 100.11874 },
    { lat: 14.47464, lng: 100.11874 },
    { lat: 14.47464, lng: 100.11786 },
  ],
  "plot-cassava": [
    { lat: 14.47448, lng: 100.11630 },
    { lat: 14.47448, lng: 100.11758 },
    { lat: 14.47370, lng: 100.11758 },
    { lat: 14.47370, lng: 100.11630 },
  ],
};

export const DEMO_OPT_IN_STORAGE_KEY = "cals-farm-demo-opt-in";
export const DEFAULT_PROVINCE_BKK_MIGRATED_KEY = "cals-farm-default-province-bkk-v1";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(db: CalsFarmDB): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  if (!seedPromise) {
    seedPromise = (async () => {
      const count = await db.farmProfile.count();
      if (count === 0) {
        await resetToEmptyFarm(db);
      } else {
        const profile = (await db.farmProfile.toArray())[0];
        if (profile?.isDemo === true) {
          const optedIn =
            typeof window === "undefined" ||
            window.localStorage.getItem(DEMO_OPT_IN_STORAGE_KEY) === "1";
          if (!optedIn) {
            await resetToEmptyFarm(db);
            return;
          }
          const existingPlots = await db.plots.toArray();
          const toBackfill = existingPlots.filter(
            (plot) =>
              Boolean(DEMO_PLOT_BOUNDARIES[plot.id]) &&
              (!plot.boundaryPoints || plot.boundaryPoints.length < 3)
          );
          if (toBackfill.length > 0) {
            await db.plots.bulkPut(
              toBackfill.map((plot) => ({
                ...plot,
                boundaryPoints: DEMO_PLOT_BOUNDARIES[plot.id],
              }))
            );
          }
        } else if (profile) {
          const alreadyMigrated =
            typeof window !== "undefined" &&
            window.localStorage.getItem(DEFAULT_PROVINCE_BKK_MIGRATED_KEY) === "1";
          if (!alreadyMigrated) {
            if (
              profile.farmName === "ฟาร์มของฉัน" &&
              profile.ownerName === "เจ้าของฟาร์ม" &&
              profile.province === "สุพรรณบุรี" &&
              profile.district === "เมืองสุพรรณบุรี"
            ) {
              await db.farmProfile.put({
                ...profile,
                province: DEFAULT_THAI_PROVINCE.province,
                district: "พระนคร",
                latitude: DEFAULT_THAI_PROVINCE.latitude,
                longitude: DEFAULT_THAI_PROVINCE.longitude,
              });
            }
            if (typeof window !== "undefined") {
              window.localStorage.setItem(DEFAULT_PROVINCE_BKK_MIGRATED_KEY, "1");
            }
          }
        }
      }
    })().finally(() => {
      seedPromise = null;
    });
  }
  return seedPromise;
}

export async function clearAllTables(db: CalsFarmDB): Promise<void> {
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
      db.attachments,
      db.quickPresets,
      db.weatherCache,
    ],
    async () => {
      await Promise.all([
        db.farmProfile.clear(),
        db.plots.clear(),
        db.cycles.clear(),
        db.inventoryItems.clear(),
        db.inventoryMovements.clear(),
        db.transactions.clear(),
        db.debts.clear(),
        db.debtPayments.clear(),
        db.workers.clear(),
        db.laborLogs.clear(),
        db.harvestSales.clear(),
        db.activities.clear(),
        db.marketPriceLogs.clear(),
        db.attachments.clear(),
        db.quickPresets.clear(),
        db.weatherCache.clear(),
      ]);
    }
  );
}

export async function resetToEmptyFarm(db: CalsFarmDB): Promise<FarmProfile> {
  await clearAllTables(db);
  const profile: FarmProfile = {
    ...createMeta("farm-main"),
    farmName: "ฟาร์มของฉัน",
    ownerName: "เจ้าของฟาร์ม",
    province: DEFAULT_THAI_PROVINCE.province,
    district: "พระนคร",
    latitude: DEFAULT_THAI_PROVINCE.latitude,
    longitude: DEFAULT_THAI_PROVINCE.longitude,
    isDemo: false,
    largeTextMode: false,
    calendarMode: "BE",
    overheadAllocationMethod: "area",
    defaultLaborDailyRate: 350,
  };
  await db.farmProfile.put(profile);
  return profile;
}

export async function seedDemoFarm(db: CalsFarmDB): Promise<void> {
  await clearAllTables(db);

  const profile: FarmProfile = {
    ...createMeta("farm-demo"),
    farmName: "Cals Farm ตัวอย่าง — สวนลุงสมชาย",
    ownerName: "สมชาย ใจดี",
    province: "สุพรรณบุรี",
    district: "เดิมบางนางบวช",
    latitude: 14.4745,
    longitude: 100.1177,
    isDemo: true,
    largeTextMode: false,
    calendarMode: "BE",
    overheadAllocationMethod: "area",
    defaultLaborDailyRate: 350,
  };

  const plots: Plot[] = [
    {
      ...createMeta("plot-rice"),
      name: "แปลงนาลุ่ม (ข้าวหอมมะลิ)",
      enterpriseType: "annual_crop",
      areaSqWah: 4000, // 10 ไร่
      boundaryPoints: DEMO_PLOT_BOUNDARIES["plot-rice"],
      ownership: "owned",
      soilType: "ดินเหนียว",
      waterSource: "คลองชลประทาน",
      notes: "แปลงนาหลัก ทำนาปีเป็นประจำ",
      isActive: true,
    },
    {
      ...createMeta("plot-durian"),
      name: "สวนทุเรียนหลังบ้าน",
      enterpriseType: "perennial",
      areaSqWah: 2000, // 5 ไร่
      boundaryPoints: DEMO_PLOT_BOUNDARIES["plot-durian"],
      ownership: "owned",
      soilType: "ดินร่วนปนทราย",
      waterSource: "สระน้ำ + สปริงเกอร์",
      notes: "ทุเรียนหมอนทองอายุ 7 ปี จำนวน 100 ต้น",
      isActive: true,
    },
    {
      ...createMeta("plot-cassava"),
      name: "ไร่มันสำปะหลังโคก",
      enterpriseType: "annual_crop",
      areaSqWah: 2600, // 6 ไร่ 2 งาน
      boundaryPoints: DEMO_PLOT_BOUNDARIES["plot-cassava"],
      ownership: "shared_profit",
      sharePercent: 30,
      soilType: "ดินร่วนทราย",
      waterSource: "น้ำฝน",
      notes: "แบ่งผลผลิตกับเจ้าของที่ดิน 70/30",
      isActive: true,
    },
  ];

  const cycles: Cycle[] = [
    {
      ...createMeta("cycle-rice-68"),
      plotId: "plot-rice",
      name: "ข้าวหอมมะลิ นาปี 68",
      cropCategory: "rice",
      cropName: "ข้าวหอมมะลิ 105",
      cycleKind: "crop_cycle",
      isEstablishmentPhase: false,
      startDate: "2025-06-15",
      expectedEndDate: "2025-11-20",
      actualEndDate: "2025-11-18",
      targetYieldKg: 6500,
      targetPricePerKg: 13.5,
      status: "closed",
      notes: "รอบปีก่อน ได้ผลผลิตดี น้ำท่าสมบูรณ์",
    },
    {
      ...createMeta("cycle-rice-69"),
      plotId: "plot-rice",
      name: "ข้าวหอมมะลิ นาปี 69",
      cropCategory: "rice",
      cropName: "ข้าวหอมมะลิ 105",
      cycleKind: "crop_cycle",
      isEstablishmentPhase: false,
      startDate: "2026-07-01",
      expectedEndDate: "2026-12-20",
      targetYieldKg: 6800,
      targetPricePerKg: 14,
      status: "active",
      notes: "กำลังรอเก็บเกี่ยวปลายเดือน ธ.ค. 2569",
    },
    {
      ...createMeta("cycle-durian-69"),
      plotId: "plot-durian",
      name: "ทุเรียนหมอนทอง รุ่นปี 69",
      cropCategory: "orchard",
      cropName: "ทุเรียนหมอนทอง",
      cycleKind: "perennial_season",
      isEstablishmentPhase: false,
      startDate: "2026-01-10",
      expectedEndDate: "2026-07-30",
      targetYieldKg: 4500,
      targetPricePerKg: 125,
      status: "harvesting",
      notes: "เริ่มตัดรุ่นแรกขายล้งแล้วบางส่วน",
    },
    {
      ...createMeta("cycle-cassava-69"),
      plotId: "plot-cassava",
      name: "มันสำปะหลัง เกษตรศาสตร์ 50 ปี 69",
      cropCategory: "field_crop",
      cropName: "มันสำปะหลัง",
      cycleKind: "crop_cycle",
      isEstablishmentPhase: false,
      startDate: "2026-04-05",
      expectedEndDate: "2027-02-15",
      targetYieldKg: 26000,
      targetPricePerKg: 2.9,
      status: "active",
      profitShareRule: {
        enabled: true,
        landownerPercent: 30,
        farmerPercent: 70,
        shareBasis: "gross_revenue",
        partnerName: "ป้าสมจิตร (เจ้าของที่)",
      },
      notes: "แบ่ง 30% ของรายได้ก่อนหักค่าขนส่งให้เจ้าของที่",
    },
  ];

  const inventoryItems: InventoryItem[] = [
    {
      ...createMeta("inv-urea"),
      name: "ปุ๋ยยูเรีย 46-0-0 (ตราหัววัว)",
      category: "fertilizer",
      baseUnit: "kg",
      packSizeLabel: "กระสอบ 50 กก.",
      packSizeInBaseUnit: 50,
      currentQty: 250,
      avgUnitCost: 17.6, // 880 บาท / กระสอบ
      reorderLevel: 100,
      npkFormula: "46-0-0",
    },
    {
      ...createMeta("inv-15-15-15"),
      name: "ปุ๋ยสูตรเสมอ 15-15-15",
      category: "fertilizer",
      baseUnit: "kg",
      packSizeLabel: "กระสอบ 50 กก.",
      packSizeInBaseUnit: 50,
      currentQty: 150,
      avgUnitCost: 22.0, // 1,100 บาท / กระสอบ
      reorderLevel: 100,
      npkFormula: "15-15-15",
    },
    {
      ...createMeta("inv-abamectin"),
      name: "อะบาเมกติน กำจัดเพลี้ยไฟ",
      category: "chemical",
      baseUnit: "ml",
      packSizeLabel: "ขวด 1,000 มล.",
      packSizeInBaseUnit: 1000,
      currentQty: 1500,
      avgUnitCost: 0.42, // 420 บาท / ลิตร
      reorderLevel: 1000,
    },
    {
      ...createMeta("inv-hormone"),
      name: "ฮอร์โมนเปิดตาดอกทุเรียน",
      category: "chemical",
      baseUnit: "ml",
      packSizeLabel: "ขวด 1,000 มล.",
      packSizeInBaseUnit: 1000,
      currentQty: 800,
      avgUnitCost: 0.65,
      reorderLevel: 1000, // ใกล้หมดเพื่อแสดงแจ้งเตือนตัวอย่าง
    },
  ];

  const debts: Debt[] = [
    {
      ...createMeta("debt-agshop"),
      creditorName: "ร้านเจ๊พร การเกษตร",
      debtType: "ag_shop_credit",
      title: "เซ็นปุ๋ย 15-15-15 และยาพ่นข้าว",
      principalAmount: 14500,
      remainingPrincipal: 14500,
      annualInterestRate: 0,
      startDate: "2026-08-12",
      dueDate: "2026-12-28",
      dueAfterCycleId: "cycle-rice-69",
      status: "open",
      notes: "ตกลงจ่ายหลังเกี่ยวข้าวนาปี 69",
    },
    {
      ...createMeta("debt-baac"),
      creditorName: "ธ.ก.ส. สาขาเดิมบางนางบวช",
      debtType: "baac_loan",
      title: "สินเชื่อทุนหมุนเวียนสวนทุเรียน",
      principalAmount: 60000,
      remainingPrincipal: 45000,
      annualInterestRate: 6.5,
      startDate: "2026-02-01",
      dueDate: "2027-01-31",
      status: "partial",
      notes: "ผ่อนชำระแล้ว 15,000 บาท",
    },
  ];

  const workers: Worker[] = [
    {
      ...createMeta("worker-somsak"),
      name: "สมศักดิ์ คุ้มไร่",
      nickname: "ช่างศักดิ์",
      phone: "081-234-5678",
      defaultWageType: "daily",
      defaultRate: 400,
      currentAdvanceBalance: 1000,
      isActive: true,
    },
    {
      ...createMeta("worker-noi"),
      name: "น้อย แสนดี",
      nickname: "ป้าน้อย",
      phone: "089-876-5432",
      defaultWageType: "contract_rai",
      defaultRate: 600,
      currentAdvanceBalance: 0,
      isActive: true,
    },
  ];

  const transactions: Transaction[] = [
    // นาปี 68 (ปิดรอบแล้ว)
    {
      ...createMeta("tx-68-1"),
      date: "2025-06-18",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "contractor_service",
      title: "ค่าจ้างไถเตรียมดินและหว่านข้าว 10 ไร่",
      amount: 9500,
      plotId: "plot-rice",
      cycleId: "cycle-rice-68",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-68-2"),
      date: "2025-07-20",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "fertilizer",
      title: "ปุ๋ยรับรองพื้น+แต่งหน้า ข้าวนาปี 68",
      amount: 13200,
      plotId: "plot-rice",
      cycleId: "cycle-rice-68",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-68-3"),
      date: "2025-11-18",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "contractor_service",
      title: "ค่ารถเกี่ยวข้าว 10 ไร่ (ไร่ละ 600)",
      amount: 6000,
      plotId: "plot-rice",
      cycleId: "cycle-rice-68",
      paymentMethod: "transfer",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-68-inc"),
      date: "2025-11-19",
      type: "income",
      ledgerScope: "plot_direct",
      category: "harvest_sale",
      title: "ขายข้าวเปลือกหอมมะลิ นาปี 68 (6,420 กก.)",
      amount: 83460,
      plotId: "plot-rice",
      cycleId: "cycle-rice-68",
      paymentMethod: "transfer",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },

    // นาปี 69 (กำลังทำ)
    {
      ...createMeta("tx-69-r1"),
      date: "2026-07-02",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "contractor_service",
      title: "จ้างรถไถเทือก+ตีดิน นาปี 69",
      amount: 7500,
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-69-r2"),
      date: "2026-07-05",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "seed_seedling",
      title: "เมล็ดพันธุ์ข้าวหอมมะลิ 105 (250 กก.)",
      amount: 6250,
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-69-r3"),
      date: "2026-08-15",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "fertilizer",
      title: "เบิกปุ๋ย 15-15-15 ใส่ข้าวรอบแรก (200 กก.)",
      amount: 4400,
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      paymentMethod: "stock_issue",
      affectsCashflow: false,
      affectsPlotCost: true,
      inventoryMovementId: "mov-rice-use-1",
      attachmentIds: [],
    },

    // สวนทุเรียน 69
    {
      ...createMeta("tx-69-d1"),
      date: "2026-02-10",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "fertilizer",
      title: "ปุ๋ยอินทรีย์+เคมี บำรุงต้นทุเรียน",
      amount: 16800,
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      paymentMethod: "transfer",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-69-d2"),
      date: "2026-03-22",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "pesticide_herbicide",
      title: "สารป้องกันเชื้อรา-เพลี้ยไฟ + ฮอร์โมน",
      amount: 8400,
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-69-d3"),
      date: "2026-05-14",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "labor_wage",
      title: "ค่าแรงโยงกิ่งและตัดแต่งผลทุเรียน",
      amount: 6400,
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-69-d-inc"),
      date: "2026-06-25",
      type: "income",
      ledgerScope: "plot_direct",
      category: "harvest_sale",
      title: "ขายทุเรียนหมอนทอง รุ่น 1 (ล้งเฮียชัย 1,450 กก.)",
      amount: 185000,
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      paymentMethod: "transfer",
      affectsCashflow: true,
      affectsPlotCost: true,
      harvestSaleId: "sale-durian-1",
      attachmentIds: [],
    },

    // ไร่มันสำปะหลัง 69
    {
      ...createMeta("tx-69-c1"),
      date: "2026-04-06",
      type: "expense",
      ledgerScope: "plot_direct",
      category: "contractor_service",
      title: "ไถดะ-ยกร่อง-จ้างเสียบท่อนพันธุ์มัน 6.5 ไร่",
      amount: 11700,
      plotId: "plot-cassava",
      cycleId: "cycle-cassava-69",
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },

    // ค่าใช้จ่ายส่วนกลางฟาร์ม (Overhead)
    {
      ...createMeta("tx-oh-1"),
      date: "2026-09-01",
      type: "expense",
      ledgerScope: "farm_overhead",
      category: "water_electricity",
      title: "ค่าไฟฟ้าปั๊มน้ำและโรงเรือน (รวมฟาร์ม)",
      amount: 4300,
      plotId: null,
      cycleId: null,
      paymentMethod: "transfer",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },
    {
      ...createMeta("tx-oh-2"),
      date: "2026-10-10",
      type: "expense",
      ledgerScope: "farm_overhead",
      category: "fuel_energy",
      title: "น้ำมันดีเซลรถไถเล็กและเครื่องตัดหญ้า",
      amount: 2150,
      plotId: null,
      cycleId: null,
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: true,
      attachmentIds: [],
    },

    // ซื้อเข้าคลังด้วยเงินเชื่อร้านเจ๊พร (ไม่นับเข้า PlotCost ซ้ำ!)
    {
      ...createMeta("tx-inv-credit"),
      date: "2026-08-12",
      type: "expense",
      ledgerScope: "inventory_purchase",
      category: "fertilizer",
      title: "รับปุ๋ย 15-15-15 (350 กก.) + ยาเข้าคลัง (เซ็นเงินเชื่อ)",
      amount: 14500,
      plotId: null,
      cycleId: null,
      paymentMethod: "credit_shop",
      affectsCashflow: false,
      affectsPlotCost: false,
      debtId: "debt-agshop",
      inventoryMovementId: "mov-in-1",
      attachmentIds: [],
    },
    // ช่างศักดิ์เบิกล่วงหน้า (Cashflow ออก แต่ยังไม่เป็นต้นทุนแปลงจนกว่าจะทำงาน/เคลียร์ยอด)
    {
      ...createMeta("tx-adv-1"),
      date: "2026-12-01",
      type: "expense",
      ledgerScope: "labor_advance",
      category: "labor_wage",
      title: "ช่างศักดิ์ เบิกค่าแรงล่วงหน้า",
      amount: 1000,
      plotId: null,
      cycleId: null,
      paymentMethod: "cash",
      affectsCashflow: true,
      affectsPlotCost: false,
      laborLogId: "labor-adv-1",
      attachmentIds: [],
    },
  ];

  const movements: InventoryMovement[] = [
    {
      ...createMeta("mov-in-1"),
      itemId: "inv-15-15-15",
      type: "purchase",
      date: "2026-08-12",
      qtyDelta: 350,
      unitCost: 22.0,
      totalCost: 7700,
      supplierDebtId: "debt-agshop",
      transactionId: "tx-inv-credit",
      notes: "รับเข้าคลังจากร้านเจ๊พร",
    },
    {
      ...createMeta("mov-rice-use-1"),
      itemId: "inv-15-15-15",
      type: "usage",
      date: "2026-08-15",
      qtyDelta: -200,
      unitCost: 22.0,
      totalCost: 4400,
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      transactionId: "tx-69-r3",
      notes: "หว่านแต่งหน้ารอบแรก",
    },
  ];

  const laborLogs: LaborLog[] = [
    {
      ...createMeta("labor-adv-1"),
      workerId: "worker-somsak",
      date: "2026-12-01",
      logType: "advance",
      workDescription: "เบิกเงินสดล่วงหน้า",
      quantity: 1,
      rate: 1000,
      grossWage: 0,
      advanceDeducted: 0,
      netPaid: 1000,
      paymentStatus: "paid",
      transactionId: "tx-adv-1",
    },
    {
      ...createMeta("labor-unpaid-1"),
      workerId: "worker-somsak",
      date: "2026-12-05",
      logType: "daily",
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      workDescription: "ตัดหญ้าและเช็กสปริงเกอร์สวนทุเรียน",
      quantity: 3,
      rate: 400,
      grossWage: 1200,
      advanceDeducted: 0,
      netPaid: 0,
      paymentStatus: "unpaid",
    },
  ];

  const harvestSales: HarvestSale[] = [
    {
      ...createMeta("sale-durian-1"),
      date: "2026-06-25",
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      buyerName: "ล้งเฮียชัย จันทบุรี",
      gradeOrVariety: "หมอนทอง เกรด AB",
      grossWeightKg: 1480,
      moistureOrTareDeductionKg: 30,
      netWeightKg: 1450,
      pricePerKg: 130,
      grossRevenue: 188500,
      transportCost: 2000,
      brokerFee: 1500,
      otherDeduction: 0,
      landownerShareAmount: 0,
      netFarmerRevenue: 185000,
      paymentReceived: "transfer",
      transactionId: "tx-69-d-inc",
      attachmentIds: [],
      notes: "ตัดรุ่นแรก ผิวน้ำหนักดี",
    },
  ];

  const activities: Activity[] = [
    {
      ...createMeta("act-1"),
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      title: "ฉีดพ่นอะบาเมกตินป้องกันเพลี้ยกระโดด",
      activityType: "spraying",
      plannedDate: "2026-12-09",
      status: "planned",
      linkedInventoryItemId: "inv-abamectin",
      linkedQtyUsed: 300,
      attachmentIds: [],
      notes: "ควรฉีดพ่นช่วงเช้าตอนลมสงบ",
    },
    {
      ...createMeta("act-2"),
      plotId: "plot-rice",
      cycleId: "cycle-rice-69",
      title: "เกี่ยวข้าวหอมมะลิ นาปี 69",
      activityType: "harvesting",
      plannedDate: "2026-12-20",
      status: "planned",
      estimatedCost: 6000,
      attachmentIds: [],
    },
    {
      ...createMeta("act-3"),
      plotId: "plot-durian",
      cycleId: "cycle-durian-69",
      title: "ใส่ปุ๋ยฟื้นต้นหลังเก็บเกี่ยว 15-15-15",
      activityType: "fertilizing",
      plannedDate: "2026-12-12",
      status: "planned",
      linkedInventoryItemId: "inv-15-15-15",
      linkedQtyUsed: 100,
      attachmentIds: [],
    },
  ];

  const marketPrices: MarketPriceLog[] = [
    {
      ...createMeta("mp-1"),
      cropName: "ข้าวเปลือกหอมมะลิ (ความชื้น 15%)",
      grade: "เกรดดี",
      sourceName: "โรงสีท่าช้าง สุพรรณฯ",
      pricePerKg: 14.2,
      recordedDate: "2026-12-05",
    },
    {
      ...createMeta("mp-2"),
      cropName: "ทุเรียนหมอนทอง",
      grade: "เกรด AB ส่งออก",
      sourceName: "ล้งเฮียชัย",
      pricePerKg: 130,
      recordedDate: "2026-12-04",
    },
    {
      ...createMeta("mp-3"),
      cropName: "มันสำปะหลังสด (เชื้อแป้ง 25%)",
      grade: "มาตรฐาน",
      sourceName: "ลานมันสามชุก",
      pricePerKg: 2.85,
      recordedDate: "2026-12-06",
    },
  ];

  const presets: QuickPreset[] = [
    {
      ...createMeta("preset-fuel"),
      label: "เติมน้ำมันเครื่องตัดหญ้า",
      category: "fuel_energy",
      defaultAmount: 300,
      defaultPaymentMethod: "cash",
      defaultPlotId: null,
    },
    {
      ...createMeta("preset-wage"),
      label: "ค่าแรงพ่นยา 1 วัน",
      category: "labor_wage",
      defaultAmount: 400,
      defaultPaymentMethod: "cash",
      defaultPlotId: "plot-rice",
    },
    {
      ...createMeta("preset-electric"),
      label: "ค่าไฟปั๊มน้ำประจำเดือน",
      category: "water_electricity",
      defaultAmount: 1200,
      defaultPaymentMethod: "transfer",
      defaultPlotId: null,
    },
  ];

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
      db.workers,
      db.laborLogs,
      db.harvestSales,
      db.activities,
      db.marketPriceLogs,
      db.quickPresets,
    ],
    async () => {
      await db.farmProfile.put(profile);
      await db.plots.bulkPut(plots);
      await db.cycles.bulkPut(cycles);
      await db.inventoryItems.bulkPut(inventoryItems);
      await db.inventoryMovements.bulkPut(movements);
      await db.transactions.bulkPut(transactions);
      await db.debts.bulkPut(debts);
      await db.workers.bulkPut(workers);
      await db.laborLogs.bulkPut(laborLogs);
      await db.harvestSales.bulkPut(harvestSales);
      await db.activities.bulkPut(activities);
      await db.marketPriceLogs.bulkPut(marketPrices);
      await db.quickPresets.bulkPut(presets);
    }
  );
}
