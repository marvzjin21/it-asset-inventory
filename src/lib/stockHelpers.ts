import { prisma } from './prisma';
import { notifyLowStock } from './notificationHelpers';

interface StockThresholds {
  [category: string]: number;
}

// Default stock thresholds by category
const DEFAULT_THRESHOLDS: StockThresholds = {
  COMPUTER: 5,
  LAPTOP: 5,
  MONITOR: 10,
  PRINTER: 3,
  PHONE: 5,
  TABLET: 5,
  ACCESSORY: 20,
  NETWORK: 5,
  SERVER: 2,
  OTHER: 5,
};

/**
 * Check for low stock levels and create notifications
 * @param customThresholds Optional custom thresholds by category
 */
export async function checkLowStock(customThresholds?: StockThresholds) {
  const thresholds = { ...DEFAULT_THRESHOLDS, ...customThresholds };

  try {
    // Get count of available assets by category
    const stockLevels = await prisma.asset.groupBy({
      by: ['category'],
      where: {
        status: 'AVAILABLE',
      },
      _count: {
        id: true,
      },
    });

    const lowStockCategories = [];
    const notificationsCreated = [];

    for (const [category, threshold] of Object.entries(thresholds)) {
      const stock = stockLevels.find((s) => s.category === category);
      const availableCount = stock?._count.id || 0;

      if (availableCount <= threshold) {
        // Check if notification already sent recently (within last 7 days)
        const existingNotification = await prisma.notification.findFirst({
          where: {
            type: 'LOW_STOCK',
            metadata: {
              path: ['category'],
              equals: category,
            },
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        });

        if (!existingNotification) {
          await notifyLowStock(category, availableCount, threshold);

          lowStockCategories.push({
            category,
            availableCount,
            threshold,
          });

          notificationsCreated.push(category);
        }
      }
    }

    return {
      success: true,
      lowStockCategories,
      notificationsCreated: notificationsCreated.length,
    };
  } catch (error) {
    console.error('Error checking low stock:', error);
    throw error;
  }
}

/**
 * Get current stock levels for all categories
 */
export async function getStockLevels() {
  const stockLevels = await prisma.asset.groupBy({
    by: ['category'],
    where: {
      status: 'AVAILABLE',
    },
    _count: {
      id: true,
    },
  });

  // Get total count by category (including non-available)
  const totalByCategory = await prisma.asset.groupBy({
    by: ['category'],
    _count: {
      id: true,
    },
  });

  const result = Object.keys(DEFAULT_THRESHOLDS).map((category) => {
    const available = stockLevels.find((s) => s.category === category)?._count.id || 0;
    const total = totalByCategory.find((s) => s.category === category)?._count.id || 0;
    const threshold = DEFAULT_THRESHOLDS[category];

    return {
      category,
      available,
      total,
      assigned: total - available,
      threshold,
      status:
        available === 0
          ? 'OUT_OF_STOCK'
          : available <= threshold / 2
          ? 'CRITICAL'
          : available <= threshold
          ? 'LOW'
          : 'GOOD',
    };
  });

  return result;
}

/**
 * Get categories that are out of stock
 */
export async function getOutOfStockCategories() {
  const stockLevels = await getStockLevels();
  return stockLevels.filter((s) => s.status === 'OUT_OF_STOCK');
}

/**
 * Get categories with low stock
 */
export async function getLowStockCategories() {
  const stockLevels = await getStockLevels();
  return stockLevels.filter((s) => s.status === 'LOW' || s.status === 'CRITICAL');
}

/**
 * Update stock thresholds (would typically be stored in a settings table)
 */
export function updateStockThresholds(customThresholds: Partial<StockThresholds>) {
  // In a real implementation, this would save to database
  // For now, this is just a helper to merge thresholds
  return { ...DEFAULT_THRESHOLDS, ...customThresholds };
}
