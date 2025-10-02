// Jest setup file for global test configuration

// Mock environment variables
process.env.DATABASE_URL = 'file:./test.db'
process.env.NEXTAUTH_URL = 'http://localhost:3000'
process.env.NEXTAUTH_SECRET = 'test-secret-key'

// Extend Jest matchers
expect.extend({
  toBeValidDate(received) {
    const pass = received instanceof Date && !isNaN(received.getTime());
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid Date`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid Date`,
        pass: false,
      };
    }
  },
});

// Global teardown - cleanup singleton instances
afterAll(async () => {
  // Dynamically import and cleanup cache and rate limiter
  try {
    const { cache } = await import('./src/lib/cache');
    const { rateLimiter } = await import('./src/lib/rateLimiter');

    cache.destroy();
    rateLimiter.destroy();
  } catch (error) {
    // Silently ignore if modules aren't loaded
  }
});
