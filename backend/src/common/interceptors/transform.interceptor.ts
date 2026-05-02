import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';

/**
 * Response Transform Interceptor — standardizes all API responses
 *
 * Wraps controller return values in: { success: true, data: ..., timestamp }
 * If response already has `success` property, passes through as-is (backward-compatible)
 *
 * Also logs slow requests (> 3s) for performance monitoring
 */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');
  private readonly SLOW_THRESHOLD_MS = 3000;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const url = request.url;
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;

        // Log slow requests
        if (duration > this.SLOW_THRESHOLD_MS) {
          const userId = request.user?.id || request.user?.sub || 'anonymous';
          this.logger.warn(
            `🐢 Slow request: ${method} ${url} took ${duration}ms (user: ${userId})`,
          );
        }
      }),
      map((data: unknown) => {
        // Skip transformation for:
        // 1. Responses that already have `success` property (backward-compatible)
        // 2. Null/undefined responses (e.g., 204 No Content)
        // 3. Buffer/Stream responses (file downloads)
        if (data === null || data === undefined) {
          return { success: true, timestamp: new Date().toISOString() };
        }

        if (Buffer.isBuffer(data) || typeof (data as any).pipe === 'function') {
          return data;
        }

        if (typeof data === 'object' && data !== null && 'success' in data) {
          return data;
        }

        // Wrap raw data in standard format
        return {
          success: true,
          data,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
