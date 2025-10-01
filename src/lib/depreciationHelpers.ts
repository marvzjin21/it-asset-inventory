import { prisma } from './prisma';
import { DepreciationMethod } from '@prisma/client';

/**
 * Calculate depreciation for an asset based on its method
 */
export function calculateDepreciation(
  purchasePrice: number,
  purchaseDate: Date,
  method: DepreciationMethod,
  usefulLifeYears: number,
  salvageValue: number = 0,
  depreciationRate?: number,
  asOfDate: Date = new Date()
): {
  depreciatedValue: number;
  accumulatedDepreciation: number;
  currentBookValue: number;
  yearsElapsed: number;
} {
  const msPerYear = 365.25 * 24 * 60 * 60 * 1000;
  const yearsElapsed = Math.max(
    0,
    (asOfDate.getTime() - purchaseDate.getTime()) / msPerYear
  );

  // Cap years elapsed at useful life
  const effectiveYears = Math.min(yearsElapsed, usefulLifeYears);

  let accumulatedDepreciation = 0;

  switch (method) {
    case 'STRAIGHT_LINE':
      accumulatedDepreciation = straightLineDepreciation(
        purchasePrice,
        salvageValue,
        usefulLifeYears,
        effectiveYears
      );
      break;

    case 'DECLINING_BALANCE':
      if (!depreciationRate) {
        throw new Error('Depreciation rate is required for declining balance method');
      }
      accumulatedDepreciation = decliningBalanceDepreciation(
        purchasePrice,
        depreciationRate,
        effectiveYears
      );
      break;

    case 'DOUBLE_DECLINING':
      accumulatedDepreciation = doubleDecliningDepreciation(
        purchasePrice,
        salvageValue,
        usefulLifeYears,
        effectiveYears
      );
      break;

    case 'SUM_OF_YEARS_DIGITS':
      accumulatedDepreciation = sumOfYearsDigitsDepreciation(
        purchasePrice,
        salvageValue,
        usefulLifeYears,
        effectiveYears
      );
      break;

    default:
      accumulatedDepreciation = straightLineDepreciation(
        purchasePrice,
        salvageValue,
        usefulLifeYears,
        effectiveYears
      );
  }

  const currentBookValue = Math.max(
    salvageValue,
    purchasePrice - accumulatedDepreciation
  );
  const depreciatedValue = purchasePrice - currentBookValue;

  return {
    depreciatedValue,
    accumulatedDepreciation,
    currentBookValue,
    yearsElapsed: effectiveYears,
  };
}

/**
 * Straight-line depreciation: (Cost - Salvage) / Useful Life × Years Elapsed
 */
function straightLineDepreciation(
  cost: number,
  salvageValue: number,
  usefulLife: number,
  yearsElapsed: number
): number {
  const annualDepreciation = (cost - salvageValue) / usefulLife;
  return annualDepreciation * yearsElapsed;
}

/**
 * Declining balance depreciation: Book Value × Rate (each year)
 */
function decliningBalanceDepreciation(
  cost: number,
  rate: number,
  yearsElapsed: number
): number {
  let bookValue = cost;
  const fullYears = Math.floor(yearsElapsed);
  const partialYear = yearsElapsed - fullYears;

  // Apply full years
  for (let i = 0; i < fullYears; i++) {
    bookValue *= 1 - rate;
  }

  // Apply partial year
  if (partialYear > 0) {
    bookValue *= 1 - rate * partialYear;
  }

  return cost - bookValue;
}

/**
 * Double declining balance: Book Value × (2 / Useful Life)
 */
function doubleDecliningDepreciation(
  cost: number,
  salvageValue: number,
  usefulLife: number,
  yearsElapsed: number
): number {
  const rate = 2 / usefulLife;
  let bookValue = cost;
  const fullYears = Math.floor(yearsElapsed);
  const partialYear = yearsElapsed - fullYears;

  // Apply full years
  for (let i = 0; i < fullYears; i++) {
    const depreciation = bookValue * rate;
    bookValue = Math.max(salvageValue, bookValue - depreciation);
  }

  // Apply partial year
  if (partialYear > 0 && bookValue > salvageValue) {
    const depreciation = bookValue * rate * partialYear;
    bookValue = Math.max(salvageValue, bookValue - depreciation);
  }

  return cost - bookValue;
}

/**
 * Sum of years digits: (Cost - Salvage) × (Remaining Life / Sum of Years)
 */
function sumOfYearsDigitsDepreciation(
  cost: number,
  salvageValue: number,
  usefulLife: number,
  yearsElapsed: number
): number {
  const depreciableAmount = cost - salvageValue;
  const sumOfYears = (usefulLife * (usefulLife + 1)) / 2;
  let totalDepreciation = 0;

  const fullYears = Math.floor(yearsElapsed);
  const partialYear = yearsElapsed - fullYears;

  // Calculate depreciation for each full year
  for (let year = 1; year <= fullYears; year++) {
    const remainingLife = usefulLife - year + 1;
    totalDepreciation += (depreciableAmount * remainingLife) / sumOfYears;
  }

  // Add partial year depreciation
  if (partialYear > 0 && fullYears < usefulLife) {
    const remainingLife = usefulLife - fullYears;
    const yearDepreciation = (depreciableAmount * remainingLife) / sumOfYears;
    totalDepreciation += yearDepreciation * partialYear;
  }

  return totalDepreciation;
}

/**
 * Calculate and update depreciation for a single asset
 */
export async function updateAssetDepreciation(assetId: string): Promise<{
  success: boolean;
  currentBookValue?: number;
  error?: string;
}> {
  try {
    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      return { success: false, error: 'Asset not found' };
    }

    if (!asset.purchasePrice || !asset.purchaseDate) {
      return {
        success: false,
        error: 'Asset must have purchase price and purchase date',
      };
    }

    const result = calculateDepreciation(
      asset.purchasePrice,
      asset.purchaseDate,
      asset.depreciationMethod || 'STRAIGHT_LINE',
      asset.usefulLifeYears || 5,
      asset.salvageValue || 0,
      asset.depreciationRate || undefined
    );

    await prisma.asset.update({
      where: { id: assetId },
      data: {
        currentBookValue: result.currentBookValue,
        lastDepreciationDate: new Date(),
      },
    });

    return {
      success: true,
      currentBookValue: result.currentBookValue,
    };
  } catch (error) {
    console.error('Error updating asset depreciation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Calculate depreciation for all assets
 */
export async function calculateAllDepreciations(): Promise<{
  updated: number;
  failed: number;
  errors: Array<{ assetId: string; error: string }>;
}> {
  const errors: Array<{ assetId: string; error: string }> = [];
  let updated = 0;
  let failed = 0;

  try {
    // Get all assets with purchase price and date
    const assets = await prisma.asset.findMany({
      where: {
        purchasePrice: { not: null },
        purchaseDate: { not: null },
        status: { not: 'DISPOSED' }, // Don't update disposed assets
      },
    });

    for (const asset of assets) {
      const result = await updateAssetDepreciation(asset.id);
      if (result.success) {
        updated++;
      } else {
        failed++;
        errors.push({ assetId: asset.id, error: result.error || 'Unknown error' });
      }
    }

    return { updated, failed, errors };
  } catch (error) {
    console.error('Error calculating depreciation for all assets:', error);
    return {
      updated,
      failed: failed + 1,
      errors: [
        ...errors,
        {
          assetId: 'ALL',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      ],
    };
  }
}

/**
 * Get assets that need replacement (high depreciation or fully depreciated)
 */
export async function getAssetsNeedingReplacement(threshold: number = 0.8): Promise<
  Array<{
    id: string;
    assetTag: string;
    name: string;
    purchasePrice: number;
    currentBookValue: number;
    depreciationPercentage: number;
    yearsOld: number;
  }>
> {
  const assets = await prisma.asset.findMany({
    where: {
      purchasePrice: { not: null },
      purchaseDate: { not: null },
      currentBookValue: { not: null },
      status: { not: 'DISPOSED' },
    },
    select: {
      id: true,
      assetTag: true,
      name: true,
      purchasePrice: true,
      currentBookValue: true,
      purchaseDate: true,
    },
  });

  const msPerYear = 365.25 * 24 * 60 * 60 * 1000;
  const now = new Date();

  return assets
    .filter((asset) => {
      const depreciationPercentage =
        1 - (asset.currentBookValue! / asset.purchasePrice!);
      return depreciationPercentage >= threshold;
    })
    .map((asset) => {
      const yearsOld = (now.getTime() - asset.purchaseDate!.getTime()) / msPerYear;
      const depreciationPercentage =
        1 - (asset.currentBookValue! / asset.purchasePrice!);

      return {
        id: asset.id,
        assetTag: asset.assetTag,
        name: asset.name,
        purchasePrice: asset.purchasePrice!,
        currentBookValue: asset.currentBookValue!,
        depreciationPercentage,
        yearsOld,
      };
    })
    .sort((a, b) => b.depreciationPercentage - a.depreciationPercentage);
}

/**
 * Get depreciation summary statistics
 */
export async function getDepreciationSummary(): Promise<{
  totalAssets: number;
  totalPurchaseValue: number;
  totalCurrentValue: number;
  totalDepreciation: number;
  depreciationPercentage: number;
  assetsNeedingReplacement: number;
}> {
  const assets = await prisma.asset.findMany({
    where: {
      purchasePrice: { not: null },
      currentBookValue: { not: null },
      status: { not: 'DISPOSED' },
    },
    select: {
      purchasePrice: true,
      currentBookValue: true,
    },
  });

  const totalPurchaseValue = assets.reduce(
    (sum, asset) => sum + (asset.purchasePrice || 0),
    0
  );
  const totalCurrentValue = assets.reduce(
    (sum, asset) => sum + (asset.currentBookValue || 0),
    0
  );
  const totalDepreciation = totalPurchaseValue - totalCurrentValue;
  const depreciationPercentage =
    totalPurchaseValue > 0 ? (totalDepreciation / totalPurchaseValue) * 100 : 0;

  const assetsNeedingReplacement = await getAssetsNeedingReplacement(0.8);

  return {
    totalAssets: assets.length,
    totalPurchaseValue,
    totalCurrentValue,
    totalDepreciation,
    depreciationPercentage,
    assetsNeedingReplacement: assetsNeedingReplacement.length,
  };
}
