import { sqWahToRaiDecimal } from "./area";
import { roundBaht } from "./money";

export interface NpkBlendInput {
  targetN: number;
  targetP: number;
  targetK: number;
  totalWeightKg: number;
  priceUreaPer50Kg?: number;
  priceDapPer50Kg?: number;
  priceMopPer50Kg?: number;
  commercialBagPricePer50Kg?: number;
}

export interface NpkBlendResult {
  urea46_0_0_Kg: number;
  dap18_46_0_Kg: number;
  mop0_0_60_Kg: number;
  fillerKg: number;
  actualNPercent: number;
  actualPPercent: number;
  actualKPercent: number;
  warningExcessN: boolean;
  warningOverWeight: boolean;
  totalEstimatedCost: number;
  costPer50KgBag: number;
  savingsVsCommercialPer50Kg: number | null;
}

/**
 * Blend straight fertilizers:
 * - Urea (46-0-0)
 * - DAP (18-46-0)
 * - MOP (0-0-60)
 */
export function calculateNpkBlend(input: NpkBlendInput): NpkBlendResult {
  const totalW = Math.max(0, input.totalWeightKg);
  const reqN = (Math.max(0, input.targetN) / 100) * totalW;
  const reqP = (Math.max(0, input.targetP) / 100) * totalW;
  const reqK = (Math.max(0, input.targetK) / 100) * totalW;

  const dapKg = reqP / 0.46;
  const nFromDap = dapKg * 0.18;
  const remainingN = reqN - nFromDap;
  const warningExcessN = remainingN < -0.01;
  const ureaKg = Math.max(0, remainingN) / 0.46;
  const mopKg = reqK / 0.6;

  const activeWeight = ureaKg + dapKg + mopKg;
  const warningOverWeight = activeWeight > totalW + 0.05;
  const fillerKg = Math.max(0, totalW - activeWeight);

  const actualTotalW = warningOverWeight ? activeWeight : totalW;
  const actualN = ureaKg * 0.46 + dapKg * 0.18;
  const actualP = dapKg * 0.46;
  const actualK = mopKg * 0.6;

  const priceUreaKg = (input.priceUreaPer50Kg ?? 880) / 50;
  const priceDapKg = (input.priceDapPer50Kg ?? 1250) / 50;
  const priceMopKg = (input.priceMopPer50Kg ?? 950) / 50;

  const totalCost = roundBaht(ureaKg * priceUreaKg + dapKg * priceDapKg + mopKg * priceMopKg);
  const costPer50KgBag = actualTotalW > 0 ? roundBaht((totalCost / actualTotalW) * 50) : 0;
  const savings =
    input.commercialBagPricePer50Kg && input.commercialBagPricePer50Kg > 0
      ? roundBaht(input.commercialBagPricePer50Kg - costPer50KgBag)
      : null;

  return {
    urea46_0_0_Kg: roundBaht(ureaKg),
    dap18_46_0_Kg: roundBaht(dapKg),
    mop0_0_60_Kg: roundBaht(mopKg),
    fillerKg: roundBaht(fillerKg),
    actualNPercent: actualTotalW > 0 ? roundBaht((actualN / actualTotalW) * 100) : 0,
    actualPPercent: actualTotalW > 0 ? roundBaht((actualP / actualTotalW) * 100) : 0,
    actualKPercent: actualTotalW > 0 ? roundBaht((actualK / actualTotalW) * 100) : 0,
    warningExcessN,
    warningOverWeight,
    totalEstimatedCost: totalCost,
    costPer50KgBag,
    savingsVsCommercialPer50Kg: savings,
  };
}

export interface SprayMixInput {
  tankSizeLiters: number; // 16, 20, 200, or drone tank
  tankCount: number;
  ratePer20Liters: number; // cc or grams per 20L standard Thai knapsack
  chemicalPricePerPack?: number;
  packSizeAmount?: number; // e.g. 1000 ml or 1000 g
}

export interface SprayMixResult {
  amountPerTank: number;
  tablespoonsPerTank: number; // 1 Thai tbsp = 15 ml/cc approx
  totalWaterLiters: number;
  totalChemicalNeeded: number;
  packsNeeded: number | null;
  estimatedCost: number | null;
}

export function calculateSprayMix(input: SprayMixInput): SprayMixResult {
  const tankSize = Math.max(0, input.tankSizeLiters);
  const tanks = Math.max(0, input.tankCount);
  const rate20L = Math.max(0, input.ratePer20Liters);

  const amountPerTank = roundBaht((rate20L / 20) * tankSize);
  const tablespoonsPerTank = roundBaht(amountPerTank / 15);
  const totalWaterLiters = roundBaht(tankSize * tanks);
  const totalChemicalNeeded = roundBaht(amountPerTank * tanks);

  let packsNeeded: number | null = null;
  let estimatedCost: number | null = null;
  if (input.packSizeAmount && input.packSizeAmount > 0) {
    packsNeeded = roundBaht(totalChemicalNeeded / input.packSizeAmount);
    if (input.chemicalPricePerPack && input.chemicalPricePerPack >= 0) {
      estimatedCost = roundBaht((totalChemicalNeeded / input.packSizeAmount) * input.chemicalPricePerPack);
    }
  }

  return {
    amountPerTank,
    tablespoonsPerTank,
    totalWaterLiters,
    totalChemicalNeeded,
    packsNeeded,
    estimatedCost,
  };
}

export interface SeedSpacingInput {
  areaSqWah: number;
  mode: "spacing" | "broadcast";
  rowSpacingM?: number;
  plantSpacingM?: number;
  replantBufferPercent?: number;
  seedRateKgPerRai?: number;
  seedPricePerKg?: number;
}

export interface SeedSpacingResult {
  areaRai: number;
  areaSqMeters: number;
  basePlantsOrHills: number;
  totalWithBuffer: number;
  totalSeedKg: number;
  estimatedCost: number | null;
}

export function calculateSeedOrSeedling(input: SeedSpacingInput): SeedSpacingResult {
  const areaRai = sqWahToRaiDecimal(input.areaSqWah);
  const areaSqMeters = Math.max(0, input.areaSqWah) * 4;
  const bufferMultiplier = 1 + Math.max(0, input.replantBufferPercent ?? 0) / 100;

  if (input.mode === "spacing") {
    const rowM = Math.max(0.05, input.rowSpacingM ?? 1);
    const plantM = Math.max(0.05, input.plantSpacingM ?? 1);
    const base = Math.round(areaSqMeters / (rowM * plantM));
    const totalWithBuffer = Math.ceil(Number((base * bufferMultiplier).toFixed(6)));
    return {
      areaRai,
      areaSqMeters,
      basePlantsOrHills: base,
      totalWithBuffer,
      totalSeedKg: 0,
      estimatedCost:
        input.seedPricePerKg !== undefined && input.seedPricePerKg > 0
          ? roundBaht(totalWithBuffer * input.seedPricePerKg)
          : null,
    };
  }

  const rateKg = Math.max(0, input.seedRateKgPerRai ?? 0);
  const totalSeedKg = roundBaht(areaRai * rateKg * bufferMultiplier);
  return {
    areaRai,
    areaSqMeters,
    basePlantsOrHills: 0,
    totalWithBuffer: 0,
    totalSeedKg,
    estimatedCost:
      input.seedPricePerKg !== undefined && input.seedPricePerKg > 0
        ? roundBaht(totalSeedKg * input.seedPricePerKg)
        : null,
  };
}

export interface ContractorFeeInput {
  areaSqWah: number;
  ratePerRai: number;
  extraFee?: number;
}

export interface ContractorFeeResult {
  areaRai: number;
  baseFee: number;
  extraFee: number;
  totalFee: number;
}

export function calculateContractorFee(input: ContractorFeeInput): ContractorFeeResult {
  const areaRai = sqWahToRaiDecimal(input.areaSqWah);
  const baseFee = roundBaht(areaRai * Math.max(0, input.ratePerRai));
  const extraFee = roundBaht(Math.max(0, input.extraFee ?? 0));
  return {
    areaRai,
    baseFee,
    extraFee,
    totalFee: roundBaht(baseFee + extraFee),
  };
}

export interface QuickBreakevenInput {
  totalCost: number;
  expectedYieldKg: number;
  expectedPricePerKg: number;
  areaSqWah?: number;
}

export interface QuickBreakevenResult {
  expectedRevenue: number;
  projectedProfit: number;
  breakevenPricePerKg: number | null;
  breakevenYieldKg: number | null;
  breakevenYieldPerRai: number | null;
  roiPercent: number | null;
}

export function calculateQuickBreakeven(input: QuickBreakevenInput): QuickBreakevenResult {
  const cost = Math.max(0, input.totalCost);
  const yieldKg = Math.max(0, input.expectedYieldKg);
  const price = Math.max(0, input.expectedPricePerKg);

  const expectedRevenue = roundBaht(yieldKg * price);
  const projectedProfit = roundBaht(expectedRevenue - cost);
  const breakevenPricePerKg = yieldKg > 0 ? roundBaht(cost / yieldKg) : null;
  const breakevenYieldKg = price > 0 ? roundBaht(cost / price) : null;
  const areaRai = input.areaSqWah ? sqWahToRaiDecimal(input.areaSqWah) : 0;
  const breakevenYieldPerRai =
    breakevenYieldKg !== null && areaRai > 0 ? roundBaht(breakevenYieldKg / areaRai) : null;
  const roiPercent = cost > 0 ? roundBaht((projectedProfit / cost) * 100) : null;

  return {
    expectedRevenue,
    projectedProfit,
    breakevenPricePerKg,
    breakevenYieldKg,
    breakevenYieldPerRai,
    roiPercent,
  };
}
