// ============================================================================
// Simple In-Memory Cache
// ============================================================================

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class Cache {
  private store: Map<string, CacheEntry<unknown>> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  /**
   * Get value from cache
   */
  get<T>(key: string): T | null {
    const entry = this.store.get(key);

    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  /**
   * Set value in cache with TTL (time to live) in seconds
   */
  set<T>(key: string, value: T, ttlSeconds: number = 300): void {
    const expiresAt = Date.now() + ttlSeconds * 1000;

    this.store.set(key, {
      value,
      expiresAt,
    });
  }

  /**
   * Delete a specific key
   */
  delete(key: string): boolean {
    return this.store.delete(key);
  }

  /**
   * Check if key exists and is not expired
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Get or set pattern - fetch from cache or execute function and cache result
   */
  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 300
  ): Promise<T> {
    const cached = this.get<T>(key);

    if (cached !== null) {
      return cached;
    }

    const value = await fetchFn();
    this.set(key, value, ttlSeconds);
    return value;
  }

  /**
   * Remove expired entries
   */
  private cleanup(): void {
    const now = Date.now();

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.store.size,
      keys: Array.from(this.store.keys()),
    };
  }

  /**
   * Stop cleanup interval
   */
  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.clear();
  }
}

// ============================================================================
// Cache Singleton with Hot-Reload Protection
// ============================================================================

// In development, Next.js hot-reloads modules, which creates new Cache instances
// This can cause memory leaks with multiple setInterval timers running
// We use a global to persist the cache instance across hot-reloads
const globalForCache = globalThis as unknown as {
  cache: Cache | undefined
}

// Clean up existing cache instance on hot-reload (development only)
if (process.env.NODE_ENV !== 'production' && globalForCache.cache) {
  globalForCache.cache.destroy()
}

// Create or reuse cache instance
export const cache = globalForCache.cache ?? new Cache()

// Store in global for hot-reload persistence in development
if (process.env.NODE_ENV !== 'production') {
  globalForCache.cache = cache
}

// ============================================================================
// Cache Key Builders
// ============================================================================

export const CacheKeys = {
  // Dashboard stats
  dashboardStats: (userId?: string) =>
    userId ? `dashboard:stats:${userId}` : 'dashboard:stats',

  // Asset counts by status
  assetsByStatus: () => 'assets:by-status',

  // Asset counts by category
  assetsByCategory: () => 'assets:by-category',

  // User counts by role
  usersByRole: () => 'users:by-role',

  // Warranty expiring soon
  warrantyExpiring: (days: number = 30) => `warranty:expiring:${days}`,

  // Stock levels
  stockLevels: () => 'stock:levels',

  // Depreciation summary
  depreciationSummary: () => 'depreciation:summary',

  // Recent audit logs
  recentAuditLogs: (limit: number = 10) => `audit:recent:${limit}`,

  // Pending approvals count
  pendingApprovalsCount: (userId?: string) =>
    userId ? `approvals:pending:count:${userId}` : 'approvals:pending:count',
};

// ============================================================================
// Cache TTL Constants (in seconds)
// ============================================================================

export const CacheTTL = {
  DASHBOARD: 60, // 1 minute - dashboard stats change frequently
  COUNTS: 300, // 5 minutes - general counts
  LISTS: 180, // 3 minutes - list data
  STATIC: 3600, // 1 hour - rarely changing data
  SHORT: 30, // 30 seconds - very dynamic data
};

// ============================================================================
// Cache Invalidation Helpers
// ============================================================================

/**
 * Invalidate all dashboard-related caches
 */
export function invalidateDashboard(): void {
  cache.delete(CacheKeys.dashboardStats());
  cache.delete(CacheKeys.assetsByStatus());
  cache.delete(CacheKeys.assetsByCategory());
  cache.delete(CacheKeys.usersByRole());
}

/**
 * Invalidate asset-related caches
 */
export function invalidateAssetCaches(): void {
  cache.delete(CacheKeys.assetsByStatus());
  cache.delete(CacheKeys.assetsByCategory());
  cache.delete(CacheKeys.stockLevels());
  invalidateDashboard();
}

/**
 * Invalidate user-related caches
 */
export function invalidateUserCaches(): void {
  cache.delete(CacheKeys.usersByRole());
  invalidateDashboard();
}

/**
 * Invalidate approval-related caches
 */
export function invalidateApprovalCaches(): void {
  // Clear all pending approval counts
  const stats = cache.getStats();
  stats.keys.forEach((key) => {
    if (key.startsWith('approvals:pending:count:')) {
      cache.delete(key);
    }
  });
}

// ============================================================================
// Decorators (Optional)
// ============================================================================

/**
 * Cacheable function wrapper
 */
export function cacheable<T extends (...args: unknown[]) => Promise<unknown>>(
  keyFn: (...args: Parameters<T>) => string,
  ttlSeconds: number = CacheTTL.COUNTS
) {
  return function (
    target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: Parameters<T>) {
      const key = keyFn(...args);
      return cache.getOrSet(key, () => originalMethod.apply(this, args), ttlSeconds);
    };

    return descriptor;
  };
}

// Export the Cache class for custom instances
export { Cache };
