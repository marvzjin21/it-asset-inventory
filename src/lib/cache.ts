// ============================================================================
// Cache Abstractions
// ============================================================================

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface CacheProvider {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<boolean>;
  has(key: string): Promise<boolean>;
  clear(): Promise<void>;
  getStats(): Promise<{ size: number; keys: string[] }>;
  getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds?: number
  ): Promise<T>;
  destroy(): Promise<void>;
}

class Cache implements CacheProvider {
  private store: Map<string, CacheEntry<unknown>> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);

    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number = 300): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;

    this.store.set(key, {
      value,
      expiresAt,
    });
  }

  async delete(key: string): Promise<boolean> {
    return this.store.delete(key);
  }

  async has(key: string): Promise<boolean> {
    const value = await this.get(key);
    return value !== null;
  }

  async clear(): Promise<void> {
    this.store.clear();
  }

  async getStats(): Promise<{ size: number; keys: string[] }> {
    const keys: string[] = [];

    for (const [key, entry] of this.store.entries()) {
      if (Date.now() > entry.expiresAt) {
        this.store.delete(key);
        continue;
      }
      keys.push(key);
    }

    return {
      size: keys.length,
      keys,
    };
  }

  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 300
  ): Promise<T> {
    const cached = await this.get<T>(key);

    if (cached !== null) {
      return cached;
    }

    const value = await fetchFn();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  private cleanup(): void {
    const now = Date.now();

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  async destroy(): Promise<void> {
    clearInterval(this.cleanupInterval);
    await this.clear();
  }
}

// ============================================================================
// Cache Singleton with Swappable Provider
// ============================================================================

const globalForCache = globalThis as unknown as {
  __itaiCache?: Cache;
};

const resolveDefaultCache = (): Cache => {
  if (process.env.NODE_ENV !== 'production') {
    if (!globalForCache.__itaiCache) {
      globalForCache.__itaiCache = new Cache();
    }
    return globalForCache.__itaiCache;
  }

  return new Cache();
};

const defaultCache = resolveDefaultCache();

export let cache: CacheProvider = defaultCache;

export function setCacheProvider(provider: CacheProvider): void {
  cache = provider;
}

// ============================================================================
// Cache Key Builders
// ============================================================================

export const CacheKeys = {
  dashboardStats: (userId?: string) =>
    userId ? `dashboard:stats:${userId}` : 'dashboard:stats',
  assetsByStatus: () => 'assets:by-status',
  assetsByCategory: () => 'assets:by-category',
  usersByRole: () => 'users:by-role',
  warrantyExpiring: (days: number = 30) => `warranty:expiring:${days}`,
  stockLevels: () => 'stock:levels',
  depreciationSummary: () => 'depreciation:summary',
  recentAuditLogs: (limit: number = 10) => `audit:recent:${limit}`,
  pendingApprovalsCount: (userId?: string) =>
    userId ? `approvals:pending:count:${userId}` : 'approvals:pending:count',
};

// ============================================================================
// Cache TTL Constants (seconds)
// ============================================================================

export const CacheTTL = {
  DASHBOARD: 60,
  COUNTS: 300,
  LISTS: 180,
  STATIC: 3600,
  SHORT: 30,
};

// ============================================================================
// Cache Invalidation Helpers
// ============================================================================

export async function invalidateDashboard(): Promise<void> {
  await Promise.all([
    cache.delete(CacheKeys.dashboardStats()),
    cache.delete(CacheKeys.assetsByStatus()),
    cache.delete(CacheKeys.assetsByCategory()),
    cache.delete(CacheKeys.usersByRole()),
  ]);
}

export async function invalidateAssetCaches(): Promise<void> {
  await Promise.all([
    cache.delete(CacheKeys.assetsByStatus()),
    cache.delete(CacheKeys.assetsByCategory()),
    cache.delete(CacheKeys.stockLevels()),
  ]);
  await invalidateDashboard();
}

export async function invalidateUserCaches(): Promise<void> {
  await cache.delete(CacheKeys.usersByRole());
  await invalidateDashboard();
}

export async function invalidateApprovalCaches(): Promise<void> {
  const stats = await cache.getStats();
  await Promise.all(
    stats.keys
      .filter((key) => key.startsWith('approvals:pending:count:'))
      .map((key) => cache.delete(key))
  );
}

// ============================================================================
// Decorators (Optional)
// ============================================================================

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

// Export the default in-memory implementation for testing and custom adapters
export { Cache };
