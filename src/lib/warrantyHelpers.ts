import { prisma } from './prisma';

/**
 * Check for assets with expiring warranties and create notifications
 * @param daysThreshold Number of days before expiration to trigger notification (default: 30)
 */
export async function checkWarrantyExpirations(daysThreshold: number = 30) {
  const today = new Date();
  const thresholdDate = new Date();
  thresholdDate.setDate(today.getDate() + daysThreshold);

  try {
    // Find assets with warranties expiring within the threshold
    const expiringAssets = await prisma.asset.findMany({
      where: {
        warrantyExpiration: {
          gte: today,
          lte: thresholdDate,
        },
        status: {
          not: 'DISPOSED',
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignments: {
          where: {
            status: 'ACTIVE',
          },
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          take: 1,
        },
      },
    });

    const notifications = [];

    for (const asset of expiringAssets) {
      const daysUntilExpiration = Math.ceil(
        (new Date(asset.warrantyExpiration!).getTime() - today.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      // Determine priority based on days until expiration
      let priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' = 'NORMAL';
      if (daysUntilExpiration <= 7) {
        priority = 'URGENT';
      } else if (daysUntilExpiration <= 15) {
        priority = 'HIGH';
      } else if (daysUntilExpiration <= 30) {
        priority = 'NORMAL';
      } else {
        priority = 'LOW';
      }

      // Create notification for the asset creator
      const creatorNotification = {
        type: 'WARRANTY_EXPIRING',
        title: `Warranty Expiring: ${asset.name}`,
        message: `The warranty for ${asset.name} (${asset.assetTag}) will expire in ${daysUntilExpiration} days on ${new Date(
          asset.warrantyExpiration!
        ).toLocaleDateString()}`,
        priority,
        userId: asset.createdById,
        relatedEntity: 'asset',
        relatedEntityId: asset.id,
        metadata: {
          assetTag: asset.assetTag,
          assetName: asset.name,
          warrantyExpiration: asset.warrantyExpiration,
          daysUntilExpiration,
        },
      };

      // Check if notification already exists (avoid duplicates)
      const existingNotification = await prisma.notification.findFirst({
        where: {
          userId: asset.createdById,
          relatedEntity: 'asset',
          relatedEntityId: asset.id,
          type: 'WARRANTY_EXPIRING',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Within last 7 days
          },
        },
      });

      if (!existingNotification) {
        notifications.push(creatorNotification);
      }

      // If asset is assigned, also notify the assignee
      if (asset.assignments.length > 0 && asset.assignments[0].assignee) {
        const assigneeId = asset.assignments[0].assignee.id;
        if (assigneeId !== asset.createdById) {
          const existingAssigneeNotification = await prisma.notification.findFirst({
            where: {
              userId: assigneeId,
              relatedEntity: 'asset',
              relatedEntityId: asset.id,
              type: 'WARRANTY_EXPIRING',
              createdAt: {
                gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              },
            },
          });

          if (!existingAssigneeNotification) {
            notifications.push({
              ...creatorNotification,
              userId: assigneeId,
            });
          }
        }
      }
    }

    // Create all notifications
    if (notifications.length > 0) {
      await prisma.notification.createMany({
        data: notifications as any,
      });
    }

    return {
      success: true,
      assetsChecked: expiringAssets.length,
      notificationsCreated: notifications.length,
    };
  } catch (error) {
    console.error('Error checking warranty expirations:', error);
    throw error;
  }
}

/**
 * Calculate warranty expiration date based on purchase date and warranty period
 * @param purchaseDate Purchase date of the asset
 * @param warrantyPeriod Warranty period string (e.g., "1 year", "6 months", "90 days")
 */
export function calculateWarrantyExpiration(
  purchaseDate: Date | string,
  warrantyPeriod: string
): Date | null {
  if (!warrantyPeriod) return null;

  const purchase = new Date(purchaseDate);
  const expiration = new Date(purchase);

  // Parse warranty period (e.g., "1 year", "6 months", "90 days")
  const match = warrantyPeriod.match(/(\d+)\s*(year|month|day)s?/i);

  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case 'year':
      expiration.setFullYear(expiration.getFullYear() + value);
      break;
    case 'month':
      expiration.setMonth(expiration.getMonth() + value);
      break;
    case 'day':
      expiration.setDate(expiration.getDate() + value);
      break;
  }

  return expiration;
}

/**
 * Get assets with expired warranties
 */
export async function getExpiredWarranties() {
  const today = new Date();

  return await prisma.asset.findMany({
    where: {
      warrantyExpiration: {
        lt: today,
      },
      status: {
        not: 'DISPOSED',
      },
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignments: {
        where: {
          status: 'ACTIVE',
        },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        take: 1,
      },
    },
    orderBy: {
      warrantyExpiration: 'asc',
    },
  });
}

/**
 * Get assets with warranties expiring soon
 */
export async function getExpiringWarranties(days: number = 30) {
  const today = new Date();
  const thresholdDate = new Date();
  thresholdDate.setDate(today.getDate() + days);

  return await prisma.asset.findMany({
    where: {
      warrantyExpiration: {
        gte: today,
        lte: thresholdDate,
      },
      status: {
        not: 'DISPOSED',
      },
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignments: {
        where: {
          status: 'ACTIVE',
        },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        take: 1,
      },
    },
    orderBy: {
      warrantyExpiration: 'asc',
    },
  });
}
