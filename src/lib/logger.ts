import { NextRequest } from 'next/server';

// ============================================================================
// Logger Configuration
// ============================================================================

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

const LOG_LEVEL = process.env.LOG_LEVEL
  ? LogLevel[process.env.LOG_LEVEL as keyof typeof LogLevel]
  : LogLevel.INFO;

// ============================================================================
// Logger Interface
// ============================================================================

export interface LogContext {
  userId?: string;
  requestId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  duration?: number;
  error?: Error | unknown;
  [key: string]: unknown;
}

// ============================================================================
// Core Logger Functions
// ============================================================================

function formatLog(level: string, message: string, context?: LogContext): string {
  const timestamp = new Date().toISOString();
  const contextStr = context ? ` | ${JSON.stringify(context)}` : '';
  return `[${timestamp}] [${level}] ${message}${contextStr}`;
}

export function debug(message: string, context?: LogContext): void {
  if (LOG_LEVEL <= LogLevel.DEBUG) {
    console.debug(formatLog('DEBUG', message, context));
  }
}

export function info(message: string, context?: LogContext): void {
  if (LOG_LEVEL <= LogLevel.INFO) {
    console.info(formatLog('INFO', message, context));
  }
}

export function warn(message: string, context?: LogContext): void {
  if (LOG_LEVEL <= LogLevel.WARN) {
    console.warn(formatLog('WARN', message, context));
  }
}

export function error(message: string, context?: LogContext): void {
  if (LOG_LEVEL <= LogLevel.ERROR) {
    console.error(formatLog('ERROR', message, context));
  }
}

// ============================================================================
// HTTP Request Logging
// ============================================================================

export interface RequestLog {
  requestId: string;
  method: string;
  path: string;
  query: string;
  userAgent?: string;
  ip?: string;
  userId?: string;
  timestamp: Date;
}

export interface ResponseLog extends RequestLog {
  statusCode: number;
  duration: number;
  error?: string;
}

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}

/**
 * Extract client IP from request
 */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  if (realIp) {
    return realIp;
  }

  return 'unknown';
}

/**
 * Log HTTP request
 */
export function logRequest(
  request: NextRequest,
  userId?: string,
  requestId?: string
): { requestId: string; startTime: number } {
  const id = requestId || generateRequestId();
  const startTime = Date.now();

  const logData: RequestLog = {
    requestId: id,
    method: request.method,
    path: request.nextUrl.pathname,
    query: request.nextUrl.search,
    userAgent: request.headers.get('user-agent') || undefined,
    ip: getClientIp(request),
    userId,
    timestamp: new Date(),
  };

  info(`${request.method} ${request.nextUrl.pathname}`, logData);

  return { requestId: id, startTime };
}

/**
 * Log HTTP response
 */
export function logResponse(
  request: NextRequest,
  statusCode: number,
  requestId: string,
  startTime: number,
  userId?: string,
  error?: Error | unknown
): void {
  const duration = Date.now() - startTime;

  const logData: ResponseLog = {
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
    query: request.nextUrl.search,
    ip: getClientIp(request),
    userId,
    timestamp: new Date(),
    statusCode,
    duration,
  };

  if (error) {
    logData.error = error instanceof Error ? error.message : String(error);
    this.error(`${request.method} ${request.nextUrl.pathname} - ${statusCode}`, logData);
  } else if (statusCode >= 500) {
    this.error(`${request.method} ${request.nextUrl.pathname} - ${statusCode}`, logData);
  } else if (statusCode >= 400) {
    warn(`${request.method} ${request.nextUrl.pathname} - ${statusCode}`, logData);
  } else {
    info(`${request.method} ${request.nextUrl.pathname} - ${statusCode} (${duration}ms)`, logData);
  }
}

// ============================================================================
// Business Logic Logging
// ============================================================================

/**
 * Log database queries (for debugging)
 */
export function logQuery(query: string, params?: unknown, duration?: number): void {
  if (LOG_LEVEL <= LogLevel.DEBUG) {
    debug('Database query', {
      query,
      params,
      duration,
    });
  }
}

/**
 * Log authentication events
 */
export function logAuth(event: string, userId?: string, success: boolean = true, error?: string): void {
  const level = success ? 'INFO' : 'WARN';
  const message = `Auth: ${event}`;

  const context: LogContext = {
    userId,
    success,
    error,
  };

  if (level === 'INFO') {
    info(message, context);
  } else {
    warn(message, context);
  }
}

/**
 * Log security events
 */
export function logSecurity(event: string, context?: LogContext): void {
  warn(`Security: ${event}`, context);
}

/**
 * Log performance metrics
 */
export function logPerformance(operation: string, duration: number, context?: LogContext): void {
  if (duration > 1000) {
    warn(`Slow operation: ${operation} (${duration}ms)`, context);
  } else {
    debug(`Performance: ${operation} (${duration}ms)`, context);
  }
}

// ============================================================================
// Logger Class (Optional OOP Interface)
// ============================================================================

export class Logger {
  private context: LogContext;

  constructor(context: LogContext = {}) {
    this.context = context;
  }

  withContext(additionalContext: LogContext): Logger {
    return new Logger({ ...this.context, ...additionalContext });
  }

  debug(message: string, context?: LogContext): void {
    debug(message, { ...this.context, ...context });
  }

  info(message: string, context?: LogContext): void {
    info(message, { ...this.context, ...context });
  }

  warn(message: string, context?: LogContext): void {
    warn(message, { ...this.context, ...context });
  }

  error(message: string, context?: LogContext): void {
    error(message, { ...this.context, ...context });
  }

  logRequest(request: NextRequest, userId?: string, requestId?: string) {
    return logRequest(request, userId, requestId);
  }

  logResponse(
    request: NextRequest,
    statusCode: number,
    requestId: string,
    startTime: number,
    userId?: string,
    error?: Error | unknown
  ): void {
    logResponse(request, statusCode, requestId, startTime, userId, error);
  }
}

// Export default logger instance
export const logger = new Logger();
