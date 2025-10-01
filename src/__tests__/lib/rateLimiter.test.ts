import { rateLimiter, RATE_LIMITS, applyRateLimit } from '@/lib/rateLimiter';
import { NextRequest } from 'next/server';
import { RateLimitError } from '@/lib/errors';

describe('Rate Limiter', () => {
  beforeEach(() => {
    rateLimiter.clear();
  });

  describe('Basic Rate Limiting', () => {
    it('should allow requests within limit', () => {
      const key = 'test-user-1';
      const limit = 5;
      const window = 60000; // 1 minute

      // Should allow 5 requests
      for (let i = 0; i < 5; i++) {
        const isLimited = rateLimiter.check(key, limit, window);
        expect(isLimited).toBe(false);
      }
    });

    it('should block requests over limit', () => {
      const key = 'test-user-2';
      const limit = 3;
      const window = 60000;

      // Make 3 requests (at limit)
      for (let i = 0; i < 3; i++) {
        rateLimiter.check(key, limit, window);
      }

      // 4th request should be blocked
      const isLimited = rateLimiter.check(key, limit, window);
      expect(isLimited).toBe(true);
    });

    it('should track different keys separately', () => {
      const limit = 2;
      const window = 60000;

      rateLimiter.check('user-1', limit, window);
      rateLimiter.check('user-1', limit, window);

      rateLimiter.check('user-2', limit, window);

      // user-1 should be at limit
      expect(rateLimiter.check('user-1', limit, window)).toBe(true);

      // user-2 should not be at limit
      expect(rateLimiter.check('user-2', limit, window)).toBe(false);
    });
  });

  describe('Window Reset', () => {
    it('should reset after window expires', async () => {
      const key = 'test-user-3';
      const limit = 2;
      const window = 100; // 100ms window

      // Use up the limit
      rateLimiter.check(key, limit, window);
      rateLimiter.check(key, limit, window);

      // Should be blocked
      expect(rateLimiter.check(key, limit, window)).toBe(true);

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Should be allowed again
      expect(rateLimiter.check(key, limit, window)).toBe(false);
    });
  });

  describe('getRemaining', () => {
    it('should return correct remaining requests', () => {
      const key = 'test-user-4';
      const limit = 5;
      const window = 60000;

      expect(rateLimiter.getRemaining(key, limit)).toBe(5);

      rateLimiter.check(key, limit, window);
      expect(rateLimiter.getRemaining(key, limit)).toBe(4);

      rateLimiter.check(key, limit, window);
      expect(rateLimiter.getRemaining(key, limit)).toBe(3);
    });

    it('should return 0 when at limit', () => {
      const key = 'test-user-5';
      const limit = 2;
      const window = 60000;

      rateLimiter.check(key, limit, window);
      rateLimiter.check(key, limit, window);

      expect(rateLimiter.getRemaining(key, limit)).toBe(0);
    });
  });

  describe('getResetTime', () => {
    it('should return reset timestamp', () => {
      const key = 'test-user-6';
      const limit = 3;
      const window = 60000;

      const beforeTime = Date.now();
      rateLimiter.check(key, limit, window);
      const resetTime = rateLimiter.getResetTime(key);

      expect(resetTime).not.toBeNull();
      expect(resetTime).toBeGreaterThanOrEqual(beforeTime + window);
    });

    it('should return null for non-existent key', () => {
      const resetTime = rateLimiter.getResetTime('nonexistent');
      expect(resetTime).toBeNull();
    });
  });

  describe('clear', () => {
    it('should clear all rate limit data', () => {
      rateLimiter.check('user-1', 5, 60000);
      rateLimiter.check('user-2', 5, 60000);

      rateLimiter.clear();

      expect(rateLimiter.getRemaining('user-1', 5)).toBe(5);
      expect(rateLimiter.getRemaining('user-2', 5)).toBe(5);
    });
  });
});

describe('applyRateLimit', () => {
  beforeEach(() => {
    rateLimiter.clear();
  });

  it('should not throw error when under limit', () => {
    const request = new NextRequest('http://localhost:3000/api/test');
    const config = { limit: 5, window: 60000 };

    expect(() => applyRateLimit(request, config, 'user-1')).not.toThrow();
  });

  it('should throw RateLimitError when over limit', () => {
    const request = new NextRequest('http://localhost:3000/api/test');
    const config = { limit: 2, window: 60000 };

    // Use up the limit
    applyRateLimit(request, config, 'user-2');
    applyRateLimit(request, config, 'user-2');

    // Should throw on next request
    expect(() => applyRateLimit(request, config, 'user-2')).toThrow(
      RateLimitError
    );
  });

  it('should use IP address when no userId provided', () => {
    const request = new NextRequest('http://localhost:3000/api/test', {
      headers: {
        'x-forwarded-for': '192.168.1.1',
      },
    });
    const config = { limit: 3, window: 60000 };

    expect(() => applyRateLimit(request, config)).not.toThrow();
  });
});

describe('RATE_LIMITS Configuration', () => {
  it('should have correct preset configurations', () => {
    expect(RATE_LIMITS.AUTH).toEqual({
      limit: 5,
      window: 15 * 60 * 1000, // 15 minutes
    });

    expect(RATE_LIMITS.API).toEqual({
      limit: 100,
      window: 15 * 60 * 1000,
    });

    expect(RATE_LIMITS.MUTATION).toEqual({
      limit: 50,
      window: 15 * 60 * 1000,
    });

    expect(RATE_LIMITS.QUERY).toEqual({
      limit: 200,
      window: 15 * 60 * 1000,
    });

    expect(RATE_LIMITS.UPLOAD).toEqual({
      limit: 20,
      window: 60 * 60 * 1000, // 1 hour
    });
  });
});
