import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  handleError,
  successResponse,
  createdResponse,
  noContentResponse,
} from '@/lib/errors';
import { z } from 'zod';

describe('Error Classes', () => {
  describe('AppError', () => {
    it('should create error with status code and message', () => {
      const error = new AppError(400, 'Test error');

      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('AppError');
    });

    it('should include error code and details', () => {
      const error = new AppError(500, 'Server error', 'ERR_CODE', {
        extra: 'data',
      });

      expect(error.code).toBe('ERR_CODE');
      expect(error.details).toEqual({ extra: 'data' });
    });
  });

  describe('ValidationError', () => {
    it('should create validation error with 400 status', () => {
      const error = new ValidationError('Invalid input');

      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.message).toBe('Invalid input');
    });
  });

  describe('AuthenticationError', () => {
    it('should create authentication error with 401 status', () => {
      const error = new AuthenticationError();

      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('AUTHENTICATION_ERROR');
      expect(error.message).toBe('Authentication required');
    });

    it('should accept custom message', () => {
      const error = new AuthenticationError('Invalid token');

      expect(error.message).toBe('Invalid token');
    });
  });

  describe('AuthorizationError', () => {
    it('should create authorization error with 403 status', () => {
      const error = new AuthorizationError();

      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('AUTHORIZATION_ERROR');
    });
  });

  describe('NotFoundError', () => {
    it('should create not found error with resource name', () => {
      const error = new NotFoundError('User');

      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('User not found');
    });

    it('should include ID in message when provided', () => {
      const error = new NotFoundError('Asset', 'asset-123');

      expect(error.message).toBe("Asset with ID 'asset-123' not found");
    });
  });

  describe('ConflictError', () => {
    it('should create conflict error with 409 status', () => {
      const error = new ConflictError('Duplicate email');

      expect(error.statusCode).toBe(409);
      expect(error.code).toBe('CONFLICT_ERROR');
      expect(error.message).toBe('Duplicate email');
    });
  });

  describe('RateLimitError', () => {
    it('should create rate limit error with 429 status', () => {
      const error = new RateLimitError();

      expect(error.statusCode).toBe(429);
      expect(error.code).toBe('RATE_LIMIT_ERROR');
    });
  });
});

describe('handleError', () => {
  // Suppress console.error during tests
  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('should handle ZodError correctly', async () => {
    const schema = z.object({
      name: z.string(),
      age: z.number(),
    });

    try {
      schema.parse({ name: 123, age: 'invalid' });
    } catch (error) {
      const response = handleError(error);
      const data = await response.json();

      expect(response.status).toBe(400);
      // Check that response contains error structure
      expect(data.error.code).toBe('VALIDATION_ERROR');
      expect(data.error.message).toBe('Invalid request data');
      expect(Array.isArray(data.error.details)).toBe(true);
    }
  });

  it('should handle AppError correctly', () => {
    const error = new ValidationError('Test validation error');
    const response = handleError(error);

    expect(response.status).toBe(400);
  });

  it('should handle generic Error', () => {
    const error = new Error('Generic error');
    const response = handleError(error);

    expect(response.status).toBe(500);
  });

  it('should handle Prisma P2002 (unique constraint)', () => {
    const prismaError = {
      code: 'P2002',
      meta: { target: ['email'] },
    };

    const response = handleError(prismaError);
    expect(response.status).toBe(409);
  });

  it('should handle Prisma P2025 (record not found)', () => {
    const prismaError = {
      code: 'P2025',
      meta: {},
    };

    const response = handleError(prismaError);
    expect(response.status).toBe(404);
  });
});

describe('Success Response Helpers', () => {
  describe('successResponse', () => {
    it('should create success response with data', () => {
      const data = { id: '123', name: 'Test' };
      const response = successResponse(data);

      expect(response.status).toBe(200);
    });

    it('should include message when provided', async () => {
      const data = { id: '123' };
      const response = successResponse(data, 'Success message');

      const json = await response.json();
      expect(json.message).toBe('Success message');
      expect(json.data).toEqual(data);
    });

    it('should include metadata when provided', async () => {
      const data = { id: '123' };
      const meta = { page: 1, total: 10 };
      const response = successResponse(data, undefined, meta);

      const json = await response.json();
      expect(json.meta).toEqual(meta);
    });
  });

  describe('createdResponse', () => {
    it('should create 201 response', () => {
      const data = { id: '123' };
      const response = createdResponse(data);

      expect(response.status).toBe(201);
    });
  });

  describe('noContentResponse', () => {
    it('should create 204 response', () => {
      const response = noContentResponse();

      expect(response.status).toBe(204);
    });
  });
});
