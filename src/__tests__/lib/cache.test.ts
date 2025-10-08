import {
  Cache,
  cache,
  CacheKeys,
  CacheTTL,
  setCacheProvider,
  type CacheProvider,
} from '@/lib/cache';

describe('Cache', () => {
  let testCache: Cache;

  beforeEach(() => {
    testCache = new Cache();
  });

  afterEach(async () => {
    await testCache.destroy();
  });

  describe('Basic Operations', () => {
    it('should set and get a value', async () => {
      await testCache.set('key1', 'value1', 60);
      const result = await testCache.get('key1');

      expect(result).toBe('value1');
    });

    it('should return null for non-existent key', async () => {
      const result = await testCache.get('nonexistent');

      expect(result).toBeNull();
    });

    it('should delete a key', async () => {
      await testCache.set('key1', 'value1', 60);
      const deleted = await testCache.delete('key1');
      const result = await testCache.get('key1');

      expect(deleted).toBe(true);
      expect(result).toBeNull();
    });

    it('should check if key exists', async () => {
      await testCache.set('key1', 'value1', 60);

      await expect(testCache.has('key1')).resolves.toBe(true);
      await expect(testCache.has('nonexistent')).resolves.toBe(false);
    });

    it('should clear all entries', async () => {
      await testCache.set('key1', 'value1', 60);
      await testCache.set('key2', 'value2', 60);
      await testCache.clear();

      await expect(testCache.has('key1')).resolves.toBe(false);
      await expect(testCache.has('key2')).resolves.toBe(false);
    });
  });

  describe('TTL (Time To Live)', () => {
    it('should expire after TTL', async () => {
      await testCache.set('key1', 'value1', 1); // 1 second TTL

      // Initially exists
      expect(await testCache.get('key1')).toBe('value1');

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 1100));

      // Should be expired
      expect(await testCache.get('key1')).toBeNull();
    });

    it('should not expire before TTL', async () => {
      await testCache.set('key1', 'value1', 10); // 10 second TTL

      // Wait 1 second
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Should still exist
      expect(await testCache.get('key1')).toBe('value1');
    });
  });

  describe('getOrSet', () => {
    it('should fetch and cache value if not exists', async () => {
      let callCount = 0;
      const fetchFn = async () => {
        callCount++;
        return 'fetched-value';
      };

      const result = await testCache.getOrSet('key1', fetchFn, 60);

      expect(result).toBe('fetched-value');
      expect(callCount).toBe(1);

      // Second call should use cache
      const result2 = await testCache.getOrSet('key1', fetchFn, 60);
      expect(result2).toBe('fetched-value');
      expect(callCount).toBe(1); // Still 1, not called again
    });

    it('should return cached value if exists', async () => {
      await testCache.set('key1', 'cached-value', 60);

      const fetchFn = async () => 'fetched-value';
      const result = await testCache.getOrSet('key1', fetchFn, 60);

      expect(result).toBe('cached-value');
    });

    it('should handle async fetch errors', async () => {
      const fetchFn = async () => {
        throw new Error('Fetch failed');
      };

      await expect(testCache.getOrSet('key1', fetchFn, 60)).rejects.toThrow(
        'Fetch failed'
      );
    });
  });

  describe('Type Safety', () => {
    it('should work with different types', async () => {
      await testCache.set('string', 'value', 60);
      await testCache.set('number', 123, 60);
      await testCache.set('object', { foo: 'bar' }, 60);
      await testCache.set('array', [1, 2, 3], 60);

      expect(await testCache.get<string>('string')).toBe('value');
      expect(await testCache.get<number>('number')).toBe(123);
      expect(await testCache.get<{ foo: string }>('object')).toEqual({ foo: 'bar' });
      expect(await testCache.get<number[]>('array')).toEqual([1, 2, 3]);
    });
  });

  describe('Statistics', () => {
    it('should return cache statistics', async () => {
      await testCache.set('key1', 'value1', 60);
      await testCache.set('key2', 'value2', 60);

      const stats = await testCache.getStats();

      expect(stats.size).toBe(2);
      expect(stats.keys).toContain('key1');
      expect(stats.keys).toContain('key2');
    });
  });
});

describe('Cache Key Builders', () => {
  it('should generate dashboard stats key', () => {
    const key = CacheKeys.dashboardStats();
    expect(key).toBe('dashboard:stats');

    const userKey = CacheKeys.dashboardStats('user-123');
    expect(userKey).toBe('dashboard:stats:user-123');
  });

  it('should generate assets by status key', () => {
    const key = CacheKeys.assetsByStatus();
    expect(key).toBe('assets:by-status');
  });

  it('should generate warranty expiring key with days', () => {
    const key = CacheKeys.warrantyExpiring(30);
    expect(key).toBe('warranty:expiring:30');

    const defaultKey = CacheKeys.warrantyExpiring();
    expect(defaultKey).toBe('warranty:expiring:30');
  });

  it('should generate pending approvals count key', () => {
    const key = CacheKeys.pendingApprovalsCount();
    expect(key).toBe('approvals:pending:count');

    const userKey = CacheKeys.pendingApprovalsCount('user-123');
    expect(userKey).toBe('approvals:pending:count:user-123');
  });
});

describe('Cache TTL Constants', () => {
  it('should have correct TTL values', () => {
    expect(CacheTTL.DASHBOARD).toBe(60);
    expect(CacheTTL.COUNTS).toBe(300);
    expect(CacheTTL.LISTS).toBe(180);
    expect(CacheTTL.STATIC).toBe(3600);
    expect(CacheTTL.SHORT).toBe(30);
  });
});

describe('Singleton Cache Instance', () => {
  const originalCache = cache;

  afterEach(async () => {
    await cache.clear();
    setCacheProvider(originalCache);
  });

  it('should use global cache instance', async () => {
    await cache.set('test-key', 'test-value', 60);
    const result = await cache.get('test-key');

    expect(result).toBe('test-value');

    // Clean up
    await cache.delete('test-key');
  });

  it('should allow swapping cache providers', async () => {
    class CustomCache implements CacheProvider {
      private map = new Map<string, unknown>();
      async get<T>(key: string): Promise<T | null> {
        return (this.map.get(key) as T) ?? null;
      }
      async set<T>(key: string, value: T, _ttlSeconds?: number): Promise<void> {
        this.map.set(key, value);
      }
      async delete(key: string): Promise<boolean> {
        return this.map.delete(key);
      }
      async has(key: string): Promise<boolean> {
        return this.map.has(key);
      }
      async clear(): Promise<void> {
        this.map.clear();
      }
      async getStats(): Promise<{ size: number; keys: string[] }> {
        return { size: this.map.size, keys: Array.from(this.map.keys()) };
      }
      async getOrSet<T>(
        key: string,
        fetchFn: () => Promise<T>,
        _ttlSeconds?: number
      ): Promise<T> {
        if (this.map.has(key)) {
          return this.map.get(key) as T;
        }
        const value = await fetchFn();
        this.map.set(key, value);
        return value;
      }
      async destroy(): Promise<void> {
        this.map.clear();
      }
    }

    const customCache = new CustomCache();
    setCacheProvider(customCache);

    await cache.set('custom-key', 'custom-value', 60);
    await expect(cache.has('custom-key')).resolves.toBe(true);
  });
});
