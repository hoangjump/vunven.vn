import { SetMetadata } from '@nestjs/common';

/**
 * Idempotency Decorator
 * Apply to POST/PUT/DELETE endpoints that perform financial operations.
 * Client must send `Idempotency-Key` header (UUID).
 *
 * @param ttlSeconds - How long to cache the response (default: 24h)
 *
 * Usage:
 *   @Idempotent()       // 24h TTL
 *   @Idempotent(3600)   // 1h TTL
 *   @Post('request')
 *   async createRequest(...) { ... }
 */
export const IDEMPOTENCY_KEY = 'idempotency';
export const Idempotent = (ttlSeconds = 86400) =>
  SetMetadata(IDEMPOTENCY_KEY, { ttlSeconds });
