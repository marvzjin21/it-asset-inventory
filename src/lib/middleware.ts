import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ZodSchema } from 'zod';
import {
  AuthenticationError,
  AuthorizationError,
  ValidationError,
  handleError,
} from '@/lib/errors';
import { applyRateLimit, getRateLimitHeaders, RATE_LIMITS } from '@/lib/rateLimiter';

// ============================================================================
// Type Definitions
// ============================================================================

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  name?: string | null;
}

export interface ValidationOptions {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

// ============================================================================
// Authentication Middleware
// ============================================================================

/**
 * Validates user authentication
 * Throws AuthenticationError if user is not authenticated
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    throw new AuthenticationError('Authentication required');
  }

  return {
    id: session.user.id,
    email: session.user.email || '',
    role: session.user.role || 'USER',
    name: session.user.name,
  };
}

/**
 * Validates user has required role
 * Throws AuthorizationError if user doesn't have required role
 */
export async function requireRole(
  allowedRoles: string[]
): Promise<AuthenticatedUser> {
  const user = await requireAuth();

  if (!allowedRoles.includes(user.role)) {
    throw new AuthorizationError(
      `This action requires one of the following roles: ${allowedRoles.join(', ')}`
    );
  }

  return user;
}

/**
 * Validates user is admin
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  return requireRole(['ADMIN']);
}

/**
 * Validates user is IT staff or admin
 */
export async function requireITStaff(): Promise<AuthenticatedUser> {
  return requireRole(['IT_STAFF', 'ADMIN']);
}

// ============================================================================
// Validation Middleware
// ============================================================================

/**
 * Validates request body against a Zod schema
 */
export async function validateBody<T>(
  request: NextRequest,
  schema: ZodSchema<T>
): Promise<T> {
  try {
    const body = await request.json();
    return schema.parse(body);
  } catch (error) {
    if (error instanceof Error && error.message.includes('JSON')) {
      throw new ValidationError('Invalid JSON in request body');
    }
    throw error;
  }
}

/**
 * Validates query parameters against a Zod schema
 */
export function validateQuery<T>(
  request: NextRequest,
  schema: ZodSchema<T>
): T {
  const searchParams = request.nextUrl.searchParams;
  const query = Object.fromEntries(searchParams.entries());
  return schema.parse(query);
}

/**
 * Validates URL parameters against a Zod schema
 */
export async function validateParams<T>(
  params: Promise<Record<string, string>>,
  schema: ZodSchema<T>
): Promise<T> {
  const resolvedParams = await params;
  return schema.parse(resolvedParams);
}

// ============================================================================
// Combined Middleware Helpers
// ============================================================================

/**
 * Validates authentication and returns user
 */
export async function withAuth<T>(
  handler: (request: NextRequest, user: AuthenticatedUser) => Promise<T>
): Promise<(request: NextRequest) => Promise<T>> {
  return async (request: NextRequest) => {
    const user = await requireAuth();
    return handler(request, user);
  };
}

/**
 * Validates authentication and role, returns user
 */
export function withRole<T>(
  allowedRoles: string[],
  handler: (request: NextRequest, user: AuthenticatedUser) => Promise<T>
): (request: NextRequest) => Promise<T> {
  return async (request: NextRequest) => {
    const user = await requireRole(allowedRoles);
    return handler(request, user);
  };
}

// ============================================================================
// Request Context Builder
// ============================================================================

export interface RequestContext<TBody = unknown, TQuery = unknown, TParams = unknown> {
  request: NextRequest;
  user: AuthenticatedUser;
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}

/**
 * Builds a request context with authentication, validation, and parsed data
 */
export async function buildContext<TBody = unknown, TQuery = unknown, TParams = unknown>(
  request: NextRequest,
  options: {
    requireAuth?: boolean;
    allowedRoles?: string[];
    bodySchema?: ZodSchema<TBody>;
    querySchema?: ZodSchema<TQuery>;
    paramsSchema?: ZodSchema<TParams>;
    params?: Promise<Record<string, string>>;
  }
): Promise<RequestContext<TBody, TQuery, TParams>> {
  const context: RequestContext<TBody, TQuery, TParams> = {
    request,
    user: { id: '', email: '', role: '' },
  };

  // Authentication
  if (options.requireAuth) {
    if (options.allowedRoles) {
      context.user = await requireRole(options.allowedRoles);
    } else {
      context.user = await requireAuth();
    }
  }

  // Body validation
  if (options.bodySchema) {
    context.body = await validateBody(request, options.bodySchema);
  }

  // Query validation
  if (options.querySchema) {
    context.query = validateQuery(request, options.querySchema);
  }

  // Params validation
  if (options.paramsSchema && options.params) {
    context.params = await validateParams(options.params, options.paramsSchema);
  }

  return context;
}

// ============================================================================
// Route Handler Wrapper
// ============================================================================

type RouteHandler<TBody = unknown, TQuery = unknown, TParams = unknown> = (
  context: RequestContext<TBody, TQuery, TParams>
) => Promise<NextResponse>;

type RouteHandlerOptions<TBody = unknown, TQuery = unknown, TParams = unknown> = {
  requireAuth?: boolean;
  allowedRoles?: string[];
  bodySchema?: ZodSchema<TBody>;
  querySchema?: ZodSchema<TQuery>;
  paramsSchema?: ZodSchema<TParams>;
  rateLimit?: { limit: number; window: number } | 'auth' | 'api' | 'mutation' | 'query' | 'upload';
};

/**
 * Wraps a route handler with authentication, validation, and error handling
 *
 * @example
 * export const POST = createHandler({
 *   requireAuth: true,
 *   allowedRoles: ['ADMIN'],
 *   bodySchema: createAssetSchema,
 * }, async ({ body, user }) => {
 *   // Handler logic
 *   return successResponse(data);
 * });
 */
export function createHandler<TBody = unknown, TQuery = unknown, TParams = unknown>(
  options: RouteHandlerOptions<TBody, TQuery, TParams>,
  handler: RouteHandler<TBody, TQuery, TParams>
) {
  return async (
    request: NextRequest,
    routeContext?: { params?: Promise<Record<string, string>> }
  ): Promise<NextResponse> => {
    try {
      // Apply rate limiting if configured
      if (options.rateLimit) {
        let rateLimitConfig: { limit: number; window: number };

        if (typeof options.rateLimit === 'string') {
          // Use preset configurations
          switch (options.rateLimit) {
            case 'auth':
              rateLimitConfig = RATE_LIMITS.AUTH;
              break;
            case 'api':
              rateLimitConfig = RATE_LIMITS.API;
              break;
            case 'mutation':
              rateLimitConfig = RATE_LIMITS.MUTATION;
              break;
            case 'query':
              rateLimitConfig = RATE_LIMITS.QUERY;
              break;
            case 'upload':
              rateLimitConfig = RATE_LIMITS.UPLOAD;
              break;
            default:
              rateLimitConfig = RATE_LIMITS.API;
          }
        } else {
          rateLimitConfig = options.rateLimit;
        }

        applyRateLimit(request, rateLimitConfig);
      }

      const context = await buildContext<TBody, TQuery, TParams>(request, {
        ...options,
        params: routeContext?.params,
      });

      const response = await handler(context);

      // Add rate limit headers if configured
      if (options.rateLimit) {
        let rateLimitConfig: { limit: number; window: number };

        if (typeof options.rateLimit === 'string') {
          switch (options.rateLimit) {
            case 'auth':
              rateLimitConfig = RATE_LIMITS.AUTH;
              break;
            case 'mutation':
              rateLimitConfig = RATE_LIMITS.MUTATION;
              break;
            case 'query':
              rateLimitConfig = RATE_LIMITS.QUERY;
              break;
            case 'upload':
              rateLimitConfig = RATE_LIMITS.UPLOAD;
              break;
            default:
              rateLimitConfig = RATE_LIMITS.API;
          }
        } else {
          rateLimitConfig = options.rateLimit;
        }

        const headers = getRateLimitHeaders(request, rateLimitConfig, context.user?.id);
        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      }

      return response;
    } catch (error) {
      return handleError(error);
    }
  };
}
