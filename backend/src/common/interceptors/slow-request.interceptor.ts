import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Slow Request Interceptor — logs requests that take longer than threshold
 *
 * Does NOT transform response data — only monitors performance.
 * Safe to use globally without affecting existing response formats.
 */
@Injectable()
export class SlowRequestInterceptor implements NestInterceptor {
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

        if (duration > this.SLOW_THRESHOLD_MS) {
          const userId =
            request.user?.userId || request.user?.sub || 'anonymous';
          this.logger.warn(
            `🐢 Slow request: ${method} ${url} took ${duration}ms (user: ${userId})`,
          );
        }
      }),
    );
  }
}
