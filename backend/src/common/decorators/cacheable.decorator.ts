import { SetMetadata } from '@nestjs/common';

/**
 * Cache key metadata key
 */
export const CACHE_KEY = 'cache:key';
export const CACHE_TTL = 'cache:ttl';

/**
 * @Cacheable() decorator — method-level cache with auto key generation
 *
 * Caches the return value of a method. Uses method name + args as cache key.
 * Must be used with CacheService manually (decorator sets metadata only).
 *
 * For automatic caching, use CacheService.getOrSet() directly instead.
 *
 * @example
 *   // In service:
 *   @Cacheable('merchants:list', 600)
 *   async getMerchants() { ... }
 *
 *   // Then in your code, check metadata or use getOrSet pattern:
 *   const merchants = await this.cache.getOrSet(
 *     'merchants:list',
 *     () => this.getMerchantsFromDB(),
 *     600
 *   );
 */
export function Cacheable(
  cacheKey: string,
  ttlSeconds?: number,
): MethodDecorator {
  return (target, propertyKey, descriptor) => {
    SetMetadata(CACHE_KEY, cacheKey)(target, propertyKey, descriptor);
    if (ttlSeconds !== undefined) {
      SetMetadata(CACHE_TTL, ttlSeconds)(target, propertyKey, descriptor);
    }
    return descriptor;
  };
}

/**
 * Generate a cache key from prefix + dynamic parts
 * @example
 *   cacheKey('merchants', 'list', { page: 1, limit: 10 })
 *   → 'cache:merchants:list:page=1&limit=10'
 */
export function cacheKey(
  prefix: string,
  ...parts: (string | number | Record<string, unknown>)[]
): string {
  const segments = [`cache:${prefix}`];

  for (const part of parts) {
    if (typeof part === 'object' && part !== null) {
      // Sort object keys for consistent cache keys
      const sorted = Object.keys(part)
        .sort()
        .filter((k) => part[k] !== undefined && part[k] !== null)
        .map((k) => `${k}=${part[k]}`)
        .join('&');
      if (sorted) segments.push(sorted);
    } else {
      segments.push(String(part));
    }
  }

  return segments.join(':');
}
