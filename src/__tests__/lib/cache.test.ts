import { Cache, cache, CacheKeys, CacheTTL } from '@/lib/cache';

describe('Cache', () => {
  let testCache: Cache;

  beforeEach(() => {
    testCache = new Cache();
  });

  afterEach(() => {
    testCache.destroy();
  });

  describe('Basic Operations', () => {
    it('should set and get a value', () => {
      testCache.set('key1', 'value1', 60);
      const result = testCache.get('key1');

      expect(result).toBe('value1');
    });

    it('should return null for non-existent key', () => {
      const result = testCache.get('nonexistent');

      expect(result).toBeNull();
    });

    it('should delete a key', () => {
      testCache.set('key1', 'value1', 60);
      const deleted = testCache.delete('key1');
      const result = testCache.get('key1');

      expect(deleted).toBe(true);
      expect(result).toBeNull();
    });

    it('should check if key exists', () => {
      testCache.set('key1', 'value1', 60);

      expect(testCache.has('key1')).toBe(true);
      expect(testCache.has('nonexistent')).toBe(false);
    });

    it('should clear all entries', () => {
      testCache.set('key1', 'value1', 60);
      testCache.set('key2', 'value2', 60);
      testCache.clear();

      expect(testCache.has('key1')).toBe(false);
      expect(testCache.has('key2')).toBe(false);
    });
  });

  describe('TTL (Time To Live)', () => {
    it('should expire after TTL', async () => {
      testCache.set('key1', 'value1', 1); // 1 second TTL

      // Initially exists
      expect(testCache.get('key1')).toBe('value1');

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 1100));

      // Should be expired
      expect(testCache.get('key1')).toBeNull();
    });

    it('should not expire before TTL', async () => {
      testCache.set('key1', 'value1', 10); // 10 second TTL

      // Wait 1 second
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Should still exist
      expect(testCache.get('key1')).toBe('value1');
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
      testCache.set('key1', 'cached-value', 60);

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
    it('should work with different types', () => {
      testCache.set('string', 'value', 60);
      testCache.set('number', 123, 60);
      testCache.set('object', { foo: 'bar' }, 60);
      testCache.set('array', [1, 2, 3], 60);

      expect(testCache.get<string>('string')).toBe('value');
      expect(testCache.get<number>('number')).toBe(123);
      expect(testCache.get<{ foo: string }>('object')).toEqual({ foo: 'bar' });
      expect(testCache.get<number[]>('array')).toEqual([1, 2, 3]);
    });
  });

  describe('Statistics', () => {
    it('should return cache statistics', () => {
      testCache.set('key1', 'value1', 60);
      testCache.set('key2', 'value2', 60);

      const stats = testCache.getStats();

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
  it('should use global cache instance', () => {
    cache.set('test-key', 'test-value', 60);
    const result = cache.get('test-key');

    expect(result).toBe('test-value');

    // Clean up
    cache.delete('test-key');
  });
});
