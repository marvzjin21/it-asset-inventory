import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

// ============================================================================
// Custom Error Classes
// ============================================================================

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, message, 'VALIDATION_ERROR', details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, message, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(403, message, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id ? `${resource} with ID '${id}' not found` : `${resource} not found`;
    super(404, message, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(409, message, 'CONFLICT_ERROR', details);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, message, 'BAD_REQUEST', details);
  }
}

export class InternalServerError extends AppError {
  constructor(message = 'Internal server error', details?: unknown) {
    super(500, message, 'INTERNAL_SERVER_ERROR', details);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(429, message, 'RATE_LIMIT_ERROR');
  }
}

// ============================================================================
// Error Response Types
// ============================================================================

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
    timestamp: string;
  };
}

// ============================================================================
// Error Handler Utility
// ============================================================================

export function handleError(error: unknown): NextResponse<ErrorResponse> {
  // Log error for debugging (in production, use proper logging service)
  console.error('API Error:', error);

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    const details = error.issues.map((err) => ({
      path: err.path.join('.'),
      message: err.message,
    }));

    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 400 }
    );
  }

  // Handle custom AppError instances
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code || 'ERROR',
          message: error.message,
          details: error.details,
          timestamp: new Date().toISOString(),
        },
      },
      { status: error.statusCode }
    );
  }

  // Handle Prisma errors
  if (error && typeof error === 'object' && 'code' in error) {
    const prismaError = error as { code: string; meta?: Record<string, unknown> };

    switch (prismaError.code) {
      case 'P2002':
        return NextResponse.json(
          {
            error: {
              code: 'UNIQUE_CONSTRAINT_VIOLATION',
              message: 'A record with this value already exists',
              details: prismaError.meta,
              timestamp: new Date().toISOString(),
            },
          },
          { status: 409 }
        );

      case 'P2025':
        return NextResponse.json(
          {
            error: {
              code: 'RECORD_NOT_FOUND',
              message: 'The requested record was not found',
              details: prismaError.meta,
              timestamp: new Date().toISOString(),
            },
          },
          { status: 404 }
        );

      case 'P2003':
        return NextResponse.json(
          {
            error: {
              code: 'FOREIGN_KEY_CONSTRAINT',
              message: 'Related record does not exist',
              details: prismaError.meta,
              timestamp: new Date().toISOString(),
            },
          },
          { status: 400 }
        );

      default:
        // Log unexpected Prisma errors
        console.error('Unexpected Prisma error:', prismaError);
    }
  }

  // Handle generic Error instances
  if (error instanceof Error) {
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: process.env.NODE_ENV === 'production'
            ? 'An unexpected error occurred'
            : error.message,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    );
  }

  // Fallback for unknown error types
  return NextResponse.json(
    {
      error: {
        code: 'UNKNOWN_ERROR',
        message: 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
      },
    },
    { status: 500 }
  );
}

// ============================================================================
// Success Response Helpers
// ============================================================================

export interface SuccessResponse<T = unknown> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

export function successResponse<T>(
  data: T,
  message?: string,
  meta?: Record<string, unknown>,
  status = 200
): NextResponse<SuccessResponse<T>> {
  return NextResponse.json(
    {
      data,
      message,
      meta,
    },
    { status }
  );
}

export function createdResponse<T>(
  data: T,
  message = 'Resource created successfully'
): NextResponse<SuccessResponse<T>> {
  return successResponse(data, message, undefined, 201);
}

export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

// ============================================================================
// Async Handler Wrapper
// ============================================================================

type AsyncRouteHandler = (
  request: Request,
  context?: { params?: Promise<Record<string, string>> }
) => Promise<NextResponse>;

/**
 * Wraps an async route handler with error handling
 * Usage: export const GET = asyncHandler(async (request) => { ... })
 */
export function asyncHandler(handler: AsyncRouteHandler): AsyncRouteHandler {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return handleError(error);
    }
  };
}
