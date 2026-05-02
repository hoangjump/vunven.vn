import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { IDEMPOTENCY_KEY } from './idempotency.decorator';

const IDEMPOTENCY_PREFIX = 'idempotency:';
const IDEMPOTENCY_LOCK_PREFIX = 'idempotency_lock:';

/**
 * Idempotency Interceptor
 * Prevents duplicate financial operations using Idempotency-Key header.
 *
 * Flow:
 * 1. Client sends POST with `Idempotency-Key: <uuid>` header
 * 2. Interceptor checks Redis for existing result
 *    - If found → return cached response (no re-execution)
 *    - If not → acquire lock, execute handler, cache result
 * 3. Concurrent requests with same key → ConflictException
 *
 * Only applies to endpoints decorated with @Idempotent()
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    // Check if endpoint has @Idempotent() decorator
    const idempotencyMeta = this.reflector.get<
      { ttlSeconds: number } | undefined
    >(IDEMPOTENCY_KEY, context.getHandler());

    if (!idempotencyMeta) {
      // No @Idempotent() decorator → pass through
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const headerIdempotencyKey = request.headers['idempotency-key'] as
      | string
      | undefined;
    const bodyClientRequestId =
      typeof request.body?.clientRequestId === 'string'
        ? request.body.clientRequestId
        : undefined;
    const idempotencyKey = headerIdempotencyKey || bodyClientRequestId;

    if (!idempotencyKey) {
      // No key → pass through (backward compatible, OTP not affected)
      return next.handle();
    }

    // Validate key format (should be UUID-like, max 128 chars)
    if (idempotencyKey.length > 128 || !/^[\w-]+$/.test(idempotencyKey)) {
      return next.handle(); // Invalid key → ignore silently
    }

    // Scope key per user to prevent cross-user attacks
    const userId = request.user?.userId || 'anon';
    const redisKey = `${IDEMPOTENCY_PREFIX}${userId}:${idempotencyKey}`;
    const lockKey = `${IDEMPOTENCY_LOCK_PREFIX}${userId}:${idempotencyKey}`;

    // 1. Check if we already have a cached response
    const cached = await this.redis.get(redisKey);
    if (cached) {
      this.logger.debug(
        `Idempotent hit: returning cached response for key ${idempotencyKey}`,
      );
      const response = context.switchToHttp().getResponse();
      response.setHeader('Idempotent-Replayed', 'true');
      return of(JSON.parse(cached));
    }

    // 2. Try to acquire lock (prevents concurrent duplicate requests)
    const lockAcquired = await this.redis.set(lockKey, '1', 'EX', 30, 'NX');
    if (!lockAcquired) {
      throw new ConflictException(
        'Yêu cầu đang được xử lý. Vui lòng đợi và không gửi lại.',
      );
    }

    // 3. Execute handler and cache the response
    const { ttlSeconds } = idempotencyMeta;

    return next.handle().pipe(
      tap({
        next: async (responseData) => {
          try {
            // Cache the successful response
            await this.redis.setex(
              redisKey,
              ttlSeconds,
              JSON.stringify(responseData),
            );
            this.logger.debug(
              `Idempotent cached: key ${idempotencyKey} (TTL: ${ttlSeconds}s)`,
            );
          } catch (err) {
            this.logger.error(`Idempotent cache error: ${err.message}`);
          } finally {
            // Always release lock
            await this.redis.del(lockKey).catch(() => {});
          }
        },
        error: async () => {
          // Release lock on error (don't cache failures)
          await this.redis.del(lockKey).catch(() => {});
        },
      }),
    );
  }
}
