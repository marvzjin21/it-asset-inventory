import { prisma } from './prisma';
import { calculateWarrantyExpiration } from './warrantyHelpers';

export interface ImportAssetRow {
  assetTag?: string;
  name: string;
  description?: string;
  category: string;
  type: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  condition: string;
  status?: string;
  location?: string;
  purchaseDate?: string;
  purchasePrice?: string;
  currency?: string;
  warranty?: string;
  notes?: string;
}

export interface ImportResult {
  success: boolean;
  row: number;
  assetTag?: string;
  error?: string;
  warnings?: string[];
}

export interface ImportSummary {
  total: number;
  successful: number;
  failed: number;
  results: ImportResult[];
}

/**
 * Validate a single asset row
 */
export function validateAssetRow(row: ImportAssetRow, rowNumber: number): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields
  if (!row.name || row.name.trim() === '') {
    errors.push('Name is required');
  }

  if (!row.category || row.category.trim() === '') {
    errors.push('Category is required');
  } else {
    // Validate category enum
    const validCategories = ['COMPUTER', 'LAPTOP', 'MONITOR', 'PRINTER', 'PHONE', 'TABLET', 'ACCESSORY', 'NETWORK', 'SERVER', 'OTHER'];
    if (!validCategories.includes(row.category.toUpperCase())) {
      errors.push(`Invalid category. Must be one of: ${validCategories.join(', ')}`);
    }
  }

  if (!row.type || row.type.trim() === '') {
    errors.push('Type is required');
  }

  if (!row.condition || row.condition.trim() === '') {
    errors.push('Condition is required');
  } else {
    // Validate condition enum
    const validConditions = ['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'];
    if (!validConditions.includes(row.condition.toUpperCase())) {
      errors.push(`Invalid condition. Must be one of: ${validConditions.join(', ')}`);
    }
  }

  // Optional status validation
  if (row.status) {
    const validStatuses = ['AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'DISPOSED', 'LOST'];
    if (!validStatuses.includes(row.status.toUpperCase())) {
      errors.push(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }
  }

  // Purchase date validation
  if (row.purchaseDate) {
    const date = new Date(row.purchaseDate);
    if (isNaN(date.getTime())) {
      errors.push('Invalid purchase date format. Use YYYY-MM-DD');
    }
  }

  // Purchase price validation
  if (row.purchasePrice) {
    const price = parseFloat(row.purchasePrice);
    if (isNaN(price) || price < 0) {
      errors.push('Invalid purchase price. Must be a positive number');
    }
  }

  // Warnings
  if (!row.serialNumber) {
    warnings.push('Serial number not provided');
  }

  if (!row.purchaseDate) {
    warnings.push('Purchase date not provided');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Import a single asset
 */
export async function importAsset(
  row: ImportAssetRow,
  rowNumber: number,
  userId: string
): Promise<ImportResult> {
  try {
    // Validate row
    const validation = validateAssetRow(row, rowNumber);
    if (!validation.valid) {
      return {
        success: false,
        row: rowNumber,
        error: validation.errors.join(', '),
        warnings: validation.warnings,
      };
    }

    // Check if asset tag already exists (if provided)
    if (row.assetTag) {
      const existing = await prisma.asset.findUnique({
        where: { assetTag: row.assetTag },
      });

      if (existing) {
        return {
          success: false,
          row: rowNumber,
          error: `Asset tag ${row.assetTag} already exists`,
          warnings: validation.warnings,
        };
      }
    }

    // Generate asset tag if not provided
    let assetTag = row.assetTag;
    if (!assetTag) {
      // Get the last asset tag
      const lastAsset = await prisma.asset.findFirst({
        where: {
          assetTag: {
            startsWith: 'AT-',
          },
        },
        orderBy: {
          assetTag: 'desc',
        },
      });

      if (lastAsset) {
        const lastNumber = parseInt(lastAsset.assetTag.replace('AT-', ''));
        assetTag = `AT-${String(lastNumber + 1).padStart(4, '0')}`;
      } else {
        assetTag = 'AT-0001';
      }
    }

    // Calculate warranty expiration if applicable
    let warrantyExpiration = null;
    if (row.warranty && row.purchaseDate) {
      warrantyExpiration = calculateWarrantyExpiration(row.purchaseDate, row.warranty);
    }

    // Create asset
    const asset = await prisma.asset.create({
      data: {
        assetTag,
        name: row.name.trim(),
        description: row.description?.trim() || null,
        category: row.category.toUpperCase() as any,
        type: row.type.trim(),
        brand: row.brand?.trim() || null,
        model: row.model?.trim() || null,
        serialNumber: row.serialNumber?.trim() || null,
        condition: row.condition.toUpperCase() as any,
        status: (row.status?.toUpperCase() as any) || 'AVAILABLE',
        location: row.location?.trim() || null,
        purchaseDate: row.purchaseDate ? new Date(row.purchaseDate) : null,
        purchasePrice: row.purchasePrice ? parseFloat(row.purchasePrice) : null,
        currency: row.currency?.toUpperCase() || 'PHP',
        warranty: row.warranty?.trim() || null,
        warrantyExpiration,
        notes: row.notes?.trim() || null,
        createdById: userId,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'IMPORT_ASSET',
        entity: 'Asset',
        entityId: asset.id,
        userId,
        details: {
          assetTag: asset.assetTag,
          name: asset.name,
          source: 'bulk_import',
        },
      },
    });

    return {
      success: true,
      row: rowNumber,
      assetTag: asset.assetTag,
      warnings: validation.warnings,
    };
  } catch (error) {
    console.error(`Error importing asset on row ${rowNumber}:`, error);
    return {
      success: false,
      row: rowNumber,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Import multiple assets
 */
export async function importAssets(
  rows: ImportAssetRow[],
  userId: string
): Promise<ImportSummary> {
  const results: ImportResult[] = [];

  for (let i = 0; i < rows.length; i++) {
    const result = await importAsset(rows[i], i + 1, userId);
    results.push(result);
  }

  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  return {
    total: rows.length,
    successful,
    failed,
    results,
  };
}

/**
 * Generate import template data
 */
export function generateImportTemplate(): ImportAssetRow[] {
  return [
    {
      name: 'Dell Laptop Example',
      description: 'Example laptop for import',
      category: 'LAPTOP',
      type: 'Laptop',
      brand: 'Dell',
      model: 'Latitude 5420',
      serialNumber: 'SN123456789',
      condition: 'NEW',
      status: 'AVAILABLE',
      location: 'IT Department',
      purchaseDate: '2024-01-15',
      purchasePrice: '45000',
      currency: 'PHP',
      warranty: '3 years',
      notes: 'Corporate laptop',
    },
    {
      name: 'HP Monitor Example',
      description: '24-inch monitor',
      category: 'MONITOR',
      type: 'LED Monitor',
      brand: 'HP',
      model: 'E24 G4',
      serialNumber: 'MON987654321',
      condition: 'EXCELLENT',
      status: 'AVAILABLE',
      location: 'Storage Room',
      purchaseDate: '2024-02-20',
      purchasePrice: '12000',
      currency: 'PHP',
      warranty: '1 year',
      notes: '',
    },
  ];
}
