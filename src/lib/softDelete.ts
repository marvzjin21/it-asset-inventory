import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

// ============================================================================
// Soft Delete Helpers
// ============================================================================

/**
 * Adds deletedAt filter to exclude soft-deleted records
 */
export function excludeDeleted<T extends { deletedAt?: Prisma.DateTimeNullableFilter | null | Date }>(
  where: T = {} as T
): T {
  return {
    ...where,
    deletedAt: null,
  };
}

/**
 * Soft delete a user
 */
export async function softDeleteUser(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      deletedAt: new Date(),
      isActive: false, // Also mark as inactive
    },
  });
}

/**
 * Restore a soft-deleted user
 */
export async function restoreUser(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      deletedAt: null,
      isActive: true,
    },
  });
}

/**
 * Permanently delete a user (hard delete)
 */
export async function hardDeleteUser(userId: string) {
  return prisma.user.delete({
    where: { id: userId },
  });
}

/**
 * Soft delete an asset
 */
export async function softDeleteAsset(assetId: string) {
  return prisma.asset.update({
    where: { id: assetId },
    data: {
      deletedAt: new Date(),
      status: 'DISPOSED', // Mark as disposed when soft deleted
    },
  });
}

/**
 * Restore a soft-deleted asset
 */
export async function restoreAsset(assetId: string) {
  return prisma.asset.update({
    where: { id: assetId },
    data: {
      deletedAt: null,
      status: 'AVAILABLE', // Restore to available status
    },
  });
}

/**
 * Permanently delete an asset (hard delete)
 */
export async function hardDeleteAsset(assetId: string) {
  return prisma.asset.delete({
    where: { id: assetId },
  });
}

/**
 * Get all soft-deleted users
 */
export async function getSoftDeletedUsers() {
  return prisma.user.findMany({
    where: {
      deletedAt: { not: null },
    },
    orderBy: { deletedAt: 'desc' },
  });
}

/**
 * Get all soft-deleted assets
 */
export async function getSoftDeletedAssets() {
  return prisma.asset.findMany({
    where: {
      deletedAt: { not: null },
    },
    orderBy: { deletedAt: 'desc' },
  });
}

/**
 * Prisma middleware to automatically exclude soft-deleted records
 * Add this to your Prisma client initialization
 */
export function applySoftDeleteMiddleware() {
  prisma.$use(async (params, next) => {
    // For User queries
    if (params.model === 'User') {
      if (params.action === 'findUnique' || params.action === 'findFirst') {
        params.action = 'findFirst';
        params.args.where = excludeDeleted(params.args.where);
      }
      if (params.action === 'findMany') {
        if (params.args.where) {
          if (params.args.where.deletedAt === undefined) {
            params.args.where = excludeDeleted(params.args.where);
          }
        } else {
          params.args.where = { deletedAt: null };
        }
      }
    }

    // For Asset queries
    if (params.model === 'Asset') {
      if (params.action === 'findUnique' || params.action === 'findFirst') {
        params.action = 'findFirst';
        params.args.where = excludeDeleted(params.args.where);
      }
      if (params.action === 'findMany') {
        if (params.args.where) {
          if (params.args.where.deletedAt === undefined) {
            params.args.where = excludeDeleted(params.args.where);
          }
        } else {
          params.args.where = { deletedAt: null };
        }
      }
    }

    // Convert delete operations to soft deletes
    if (params.model === 'User' && params.action === 'delete') {
      params.action = 'update';
      params.args.data = { deletedAt: new Date(), isActive: false };
    }

    if (params.model === 'Asset' && params.action === 'delete') {
      params.action = 'update';
      params.args.data = { deletedAt: new Date(), status: 'DISPOSED' };
    }

    if (params.model === 'User' && params.action === 'deleteMany') {
      params.action = 'updateMany';
      if (params.args.data !== undefined) {
        params.args.data.deletedAt = new Date();
        params.args.data.isActive = false;
      } else {
        params.args.data = { deletedAt: new Date(), isActive: false };
      }
    }

    if (params.model === 'Asset' && params.action === 'deleteMany') {
      params.action = 'updateMany';
      if (params.args.data !== undefined) {
        params.args.data.deletedAt = new Date();
        params.args.data.status = 'DISPOSED';
      } else {
        params.args.data = { deletedAt: new Date(), status: 'DISPOSED' };
      }
    }

    return next(params);
  });
}

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Check if a user is soft-deleted
 */
export function isUserDeleted(user: { deletedAt: Date | null }): boolean {
  return user.deletedAt !== null;
}

/**
 * Check if an asset is soft-deleted
 */
export function isAssetDeleted(asset: { deletedAt: Date | null }): boolean {
  return asset.deletedAt !== null;
}
