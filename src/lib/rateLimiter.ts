import { NextRequest } from 'next/server';
import { RateLimitError } from './errors';

// ============================================================================
// In-Memory Rate Limiter
// ============================================================================

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private store: Map<string, RateLimitEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store.entries()) {
        if (now > entry.resetTime) {
          this.store.delete(key);
        }
      }
    }, 60000);
  }

  /**
   * Check if request should be rate limited
   * @param key Unique identifier (e.g., IP address or user ID)
   * @param limit Maximum number of requests
   * @param window Time window in milliseconds
   * @returns true if rate limit exceeded
   */
  check(key: string, limit: number, window: number): boolean {
    const now = Date.now();
    const entry = this.store.get(key);

    if (!entry || now > entry.resetTime) {
      // Create new entry or reset expired entry
      this.store.set(key, {
        count: 1,
        resetTime: now + window,
      });
      return false;
    }

    if (entry.count >= limit) {
      return true; // Rate limit exceeded
    }

    // Increment count
    entry.count++;
    return false;
  }

  /**
   * Get remaining requests for a key
   */
  getRemaining(key: string, limit: number): number {
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.resetTime) {
      return limit;
    }
    return Math.max(0, limit - entry.count);
  }

  /**
   * Get reset time for a key
   */
  getResetTime(key: string): number | null {
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.resetTime) {
      return null;
    }
    return entry.resetTime;
  }

  /**
   * Clear all entries (useful for testing)
   */
  clear(): void {
    this.store.clear();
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
// Rate Limiter Singleton with Hot-Reload Protection
// ============================================================================

// In development, Next.js hot-reloads modules, which creates new RateLimiter instances
// This can cause memory leaks with multiple setInterval timers running
// We use a global to persist the rate limiter instance across hot-reloads
const globalForRateLimiter = globalThis as unknown as {
  rateLimiter: RateLimiter | undefined
}

// Clean up existing rate limiter instance on hot-reload (development only)
if (process.env.NODE_ENV !== 'production' && globalForRateLimiter.rateLimiter) {
  globalForRateLimiter.rateLimiter.destroy()
}

// Create or reuse rate limiter instance
const rateLimiter = globalForRateLimiter.rateLimiter ?? new RateLimiter()

// Store in global for hot-reload persistence in development
if (process.env.NODE_ENV !== 'production') {
  globalForRateLimiter.rateLimiter = rateLimiter
}

// ============================================================================
// Rate Limit Configurations
// ============================================================================

export const RATE_LIMITS = {
  // Authentication routes - stricter limits
  AUTH: {
    limit: 5,
    window: 15 * 60 * 1000, // 15 minutes
  },
  // General API routes
  API: {
    limit: 100,
    window: 15 * 60 * 1000, // 15 minutes
  },
  // Resource creation/mutation
  MUTATION: {
    limit: 50,
    window: 15 * 60 * 1000, // 15 minutes
  },
  // Search/query operations
  QUERY: {
    limit: 200,
    window: 15 * 60 * 1000, // 15 minutes
  },
  // File uploads
  UPLOAD: {
    limit: 20,
    window: 60 * 60 * 1000, // 1 hour
  },
};

// ============================================================================
// Rate Limiting Middleware
// ============================================================================

/**
 * Get client identifier from request
 * Uses IP address and user ID if available
 */
function getClientId(request: NextRequest, userId?: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';

  return userId ? `user:${userId}` : `ip:${ip}`;
}

/**
 * Apply rate limiting to a request
 */
export function applyRateLimit(
  request: NextRequest,
  config: { limit: number; window: number },
  userId?: string
): void {
  const clientId = getClientId(request, userId);
  const isLimited = rateLimiter.check(clientId, config.limit, config.window);

  if (isLimited) {
    const resetTime = rateLimiter.getResetTime(clientId);
    const resetIn = resetTime ? Math.ceil((resetTime - Date.now()) / 1000) : 0;

    throw new RateLimitError(
      `Rate limit exceeded. Try again in ${resetIn} seconds.`
    );
  }
}

/**
 * Get rate limit headers for response
 */
export function getRateLimitHeaders(
  request: NextRequest,
  config: { limit: number; window: number },
  userId?: string
): Record<string, string> {
  const clientId = getClientId(request, userId);
  const remaining = rateLimiter.getRemaining(clientId, config.limit);
  const resetTime = rateLimiter.getResetTime(clientId);

  return {
    'X-RateLimit-Limit': String(config.limit),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': resetTime ? String(Math.ceil(resetTime / 1000)) : String(0),
  };
}

/**
 * Rate limit wrapper for route handlers
 */
export function withRateLimit<T>(
  config: { limit: number; window: number },
  handler: (request: NextRequest, userId?: string) => Promise<T>
): (request: NextRequest, userId?: string) => Promise<T> {
  return async (request: NextRequest, userId?: string) => {
    applyRateLimit(request, config, userId);
    return handler(request, userId);
  };
}

// Export singleton for testing
export { rateLimiter };
