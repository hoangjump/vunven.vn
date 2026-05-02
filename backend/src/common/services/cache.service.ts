import { Injectable, Logger } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

/**
 * Centralized Cache Service — wraps Redis with typed, safe operations
 *
 * Features:
 * - Type-safe get/set with automatic JSON serialization
 * - TTL management with sensible defaults
 * - Pattern-based cache invalidation (by prefix/tag)
 * - Atomic increment/decrement
 * - Hash operations for structured data
 * - Error resilience — cache failures don't crash the app
 * - Cache statistics for monitoring
 *
 * Usage:
 *   constructor(private readonly cache: CacheService) {}
 *
 *   // Simple get/set
 *   await this.cache.set('user:123', userData, 300); // 5 min
 *   const user = await this.cache.get<User>('user:123');
 *
 *   // getOrSet (cache-aside pattern)
 *   const merchants = await this.cache.getOrSet('merchants:all', () => this.repo.find(), 600);
 *
 *   // Invalidate by prefix
 *   await this.cache.deleteByPrefix('merchants:');
 */
@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  /** Default TTL constants (seconds) */
  static readonly TTL = {
    SHORT: 60, // 1 minute — frequently changing data
    MEDIUM: 300, // 5 minutes — standard cache
    LONG: 1800, // 30 minutes — semi-static data
    HOUR: 3600, // 1 hour
    DAY: 86400, // 24 hours — static/config data
    WEEK: 604800, // 7 days
  } as const;

  /** Key prefixes for organized cache namespacing */
  static readonly PREFIX = {
    MERCHANTS: 'cache:merchants:',
    CATEGORIES: 'cache:categories:',
    USER: 'cache:user:',
    CONFIG: 'cache:config:',
    STATS: 'cache:stats:',
    DEALS: 'cache:deals:',
    PRODUCTS: 'cache:products:',
    CMS: 'cache:cms:',
    RANKS: 'cache:ranks:',
  } as const;

  constructor(@InjectRedis() private readonly redis: Redis) {}

  // ══════════════════════════════════════════════════════════
  // Basic Operations
  // ══════════════════════════════════════════════════════════

  /**
   * Get a cached value (auto-deserialized from JSON)
   */
  async get<T = unknown>(key: string): Promise<T | null> {
    try {
      const value = await this.redis.get(key);
      if (value === null) return null;
      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.warn(`Cache GET error [${key}]: ${(error as Error).message}`);
      return null;
    }
  }

  /**
   * Set a cached value with TTL (auto-serialized to JSON)
   * @param ttlSeconds TTL in seconds (default: 5 minutes)
   */
  async set(
    key: string,
    value: unknown,
    ttlSeconds: number = CacheService.TTL.MEDIUM,
  ): Promise<boolean> {
    try {
      await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      this.logger.warn(`Cache SET error [${key}]: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Set value only if key doesn't exist (NX) — useful for locks
   * @returns true if set, false if key already existed
   */
  async setNX(
    key: string,
    value: unknown,
    ttlSeconds: number,
  ): Promise<boolean> {
    try {
      const result = await this.redis.set(
        key,
        JSON.stringify(value),
        'EX',
        ttlSeconds,
        'NX',
      );
      return result === 'OK';
    } catch (error) {
      this.logger.warn(
        `Cache SETNX error [${key}]: ${(error as Error).message}`,
      );
      return false;
    }
  }

  /**
   * Delete a cached key
   */
  async del(key: string): Promise<boolean> {
    try {
      await this.redis.del(key);
      return true;
    } catch (error) {
      this.logger.warn(`Cache DEL error [${key}]: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Delete multiple keys at once
   */
  async delMany(keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    try {
      return await this.redis.del(...keys);
    } catch (error) {
      this.logger.warn(`Cache DEL_MANY error: ${(error as Error).message}`);
      return 0;
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      return (await this.redis.exists(key)) === 1;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get remaining TTL of a key (seconds). Returns -1 if no TTL, -2 if not found.
   */
  async ttl(key: string): Promise<number> {
    try {
      return await this.redis.ttl(key);
    } catch {
      return -2;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Cache-Aside Pattern
  // ══════════════════════════════════════════════════════════

  /**
   * Get from cache, or execute factory and cache the result
   *
   * @example
   *   const merchants = await cache.getOrSet(
   *     'cache:merchants:all',
   *     () => this.merchantRepo.find(),
   *     600
   *   );
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttlSeconds = CacheService.TTL.MEDIUM,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const value = await factory();
    // Don't cache null/undefined results from factory
    if (value !== null && value !== undefined) {
      await this.set(key, value, ttlSeconds);
    }
    return value;
  }

  // ══════════════════════════════════════════════════════════
  // Pattern-based Invalidation
  // ══════════════════════════════════════════════════════════

  /**
   * Delete all keys matching a prefix
   * Uses SCAN (non-blocking) instead of KEYS (blocking)
   *
   * @example
   *   await cache.deleteByPrefix('cache:merchants:'); // Invalidate all merchant cache
   */
  async deleteByPrefix(prefix: string): Promise<number> {
    try {
      let cursor = '0';
      let totalDeleted = 0;

      do {
        const [nextCursor, keys] = await this.redis.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = nextCursor;

        if (keys.length > 0) {
          totalDeleted += await this.redis.del(...keys);
        }
      } while (cursor !== '0');

      if (totalDeleted > 0) {
        this.logger.debug(
          `Invalidated ${totalDeleted} keys with prefix: ${prefix}`,
        );
      }
      return totalDeleted;
    } catch (error) {
      this.logger.warn(
        `Cache DELETE_PREFIX error [${prefix}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Atomic Counters
  // ══════════════════════════════════════════════════════════

  /**
   * Increment a counter (creates key if not exists)
   */
  async incr(key: string, ttlSeconds?: number): Promise<number> {
    try {
      const value = await this.redis.incr(key);
      // Set TTL only on first increment (when value becomes 1)
      if (ttlSeconds && value === 1) {
        await this.redis.expire(key, ttlSeconds);
      }
      return value;
    } catch (error) {
      this.logger.warn(
        `Cache INCR error [${key}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  /**
   * Increment by a specific amount
   */
  async incrBy(
    key: string,
    amount: number,
    ttlSeconds?: number,
  ): Promise<number> {
    try {
      const value = await this.redis.incrby(key, amount);
      if (ttlSeconds && value === amount) {
        await this.redis.expire(key, ttlSeconds);
      }
      return value;
    } catch (error) {
      this.logger.warn(
        `Cache INCRBY error [${key}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  /**
   * Decrement a counter
   */
  async decr(key: string): Promise<number> {
    try {
      return await this.redis.decr(key);
    } catch (error) {
      this.logger.warn(
        `Cache DECR error [${key}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Hash Operations (for structured data)
  // ══════════════════════════════════════════════════════════

  /**
   * Set a hash field
   */
  async hset(key: string, field: string, value: unknown): Promise<boolean> {
    try {
      await this.redis.hset(key, field, JSON.stringify(value));
      return true;
    } catch (error) {
      this.logger.warn(
        `Cache HSET error [${key}:${field}]: ${(error as Error).message}`,
      );
      return false;
    }
  }

  /**
   * Get a hash field
   */
  async hget<T = unknown>(key: string, field: string): Promise<T | null> {
    try {
      const value = await this.redis.hget(key, field);
      if (value === null) return null;
      return JSON.parse(value) as T;
    } catch (error) {
      this.logger.warn(
        `Cache HGET error [${key}:${field}]: ${(error as Error).message}`,
      );
      return null;
    }
  }

  /**
   * Get all hash fields
   */
  async hgetall<T = unknown>(key: string): Promise<Record<string, T> | null> {
    try {
      const data = await this.redis.hgetall(key);
      if (!data || Object.keys(data).length === 0) return null;

      const result: Record<string, T> = {};
      for (const [field, value] of Object.entries(data)) {
        try {
          result[field] = JSON.parse(value) as T;
        } catch {
          result[field] = value as unknown as T;
        }
      }
      return result;
    } catch (error) {
      this.logger.warn(
        `Cache HGETALL error [${key}]: ${(error as Error).message}`,
      );
      return null;
    }
  }

  /**
   * Delete a hash field
   */
  async hdel(key: string, ...fields: string[]): Promise<number> {
    try {
      return await this.redis.hdel(key, ...fields);
    } catch (error) {
      this.logger.warn(
        `Cache HDEL error [${key}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Set Operations (for unique collections)
  // ══════════════════════════════════════════════════════════

  /**
   * Add to a set
   */
  async sadd(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.redis.sadd(key, ...members);
    } catch (error) {
      this.logger.warn(
        `Cache SADD error [${key}]: ${(error as Error).message}`,
      );
      return 0;
    }
  }

  /**
   * Check if member exists in set
   */
  async sismember(key: string, member: string): Promise<boolean> {
    try {
      return (await this.redis.sismember(key, member)) === 1;
    } catch (error) {
      return false;
    }
  }

  /**
   * Remove from set
   */
  async srem(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.redis.srem(key, ...members);
    } catch (error) {
      return 0;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Rate Limiting Helper
  // ══════════════════════════════════════════════════════════

  /**
   * Check rate limit using sliding window counter
   * @returns { allowed: boolean, remaining: number, resetIn: number }
   */
  async checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number,
  ): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
    try {
      const current = await this.redis.incr(key);
      if (current === 1) {
        await this.redis.expire(key, windowSeconds);
      }

      const ttl = await this.redis.ttl(key);
      const remaining = Math.max(0, maxRequests - current);

      return {
        allowed: current <= maxRequests,
        remaining,
        resetIn: ttl > 0 ? ttl : windowSeconds,
      };
    } catch (error) {
      this.logger.warn(
        `Rate limit check error [${key}]: ${(error as Error).message}`,
      );
      return { allowed: true, remaining: maxRequests, resetIn: windowSeconds };
    }
  }

  // ══════════════════════════════════════════════════════════
  // Pipeline for batch operations
  // ══════════════════════════════════════════════════════════

  /**
   * Get multiple keys at once (pipeline)
   */
  async mget<T = unknown>(keys: string[]): Promise<(T | null)[]> {
    if (keys.length === 0) return [];
    try {
      const values = await this.redis.mget(...keys);
      return values.map((v) => {
        if (v === null) return null;
        try {
          return JSON.parse(v) as T;
        } catch {
          return null;
        }
      });
    } catch (error) {
      this.logger.warn(`Cache MGET error: ${(error as Error).message}`);
      return keys.map(() => null);
    }
  }

  // ══════════════════════════════════════════════════════════
  // Monitoring & Stats
  // ══════════════════════════════════════════════════════════

  /**
   * Get cache stats (for admin monitoring)
   */
  async getStats(): Promise<{
    connected: boolean;
    usedMemory: string;
    totalKeys: number;
    uptimeSeconds: number;
  }> {
    try {
      const info = await this.redis.info('memory');
      const keyspace = await this.redis.info('keyspace');
      const serverInfo = await this.redis.info('server');

      const usedMemory =
        info.match(/used_memory_human:(\S+)/)?.[1] || 'unknown';
      const totalKeys = keyspace.match(/keys=(\d+)/)?.[1] || '0';
      const uptime = serverInfo.match(/uptime_in_seconds:(\d+)/)?.[1] || '0';

      return {
        connected: true,
        usedMemory,
        totalKeys: parseInt(totalKeys, 10),
        uptimeSeconds: parseInt(uptime, 10),
      };
    } catch {
      return {
        connected: false,
        usedMemory: 'N/A',
        totalKeys: 0,
        uptimeSeconds: 0,
      };
    }
  }

  /**
   * Ping Redis to check connectivity
   */
  async ping(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }
}
