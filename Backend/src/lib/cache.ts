import { getRedisClient, redisStatus } from './redis';

/**
 * Unified caching service with Redis backend and in-memory fallback.
 * Thread-safe and optimized for production use.
 */
export class CacheService {
  private memoryCache = new Map<string, { value: unknown; expiresAt: number }>();
  private cleanupInterval?: NodeJS.Timeout;

  constructor() {
    // Clean expired memory cache entries every minute
    if (redisStatus() !== 'ready') {
      this.cleanupInterval = setInterval(() => this.cleanupMemoryCache(), 60_000);
    }
  }

  private get enabled(): boolean {
    return redisStatus() === 'ready';
  }

  private get redis() {
    return this.enabled ? getRedisClient() : null;
  }

  private cleanupMemoryCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.expiresAt <= now) {
        this.memoryCache.delete(key);
      }
    }
  }

  /**
   * Get cached value. Returns null if not found or expired.
   */
  async get<T>(key: string): Promise<T | null> {
    const redis = this.redis;
    if (redis) {
      try {
        const value = await redis.get(key);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        console.error('Cache get error:', error);
        return null;
      }
    }

    // Fallback to memory cache
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  /**
   * Set cached value with optional TTL in seconds.
   */
  async set(key: string, value: unknown, ttl?: number): Promise<void> {
    const redis = this.redis;
    if (redis) {
      try {
        const serialized = JSON.stringify(value);
        if (ttl) {
          await redis.setex(key, ttl, serialized);
        } else {
          await redis.set(key, serialized);
        }
      } catch (error) {
        console.error('Cache set error:', error);
      }
      return;
    }

    // Fallback to memory cache
    const expiresAt = ttl ? Date.now() + ttl * 1000 : Number.MAX_SAFE_INTEGER;
    this.memoryCache.set(key, { value, expiresAt });
  }

  /**
   * Delete cached value.
   */
  async del(key: string): Promise<void> {
    const redis = this.redis;
    if (redis) {
      try {
        await redis.del(key);
      } catch (error) {
        console.error('Cache del error:', error);
      }
      return;
    }

    this.memoryCache.delete(key);
  }

  /**
   * Invalidate all keys matching a pattern (Redis only).
   * Pattern examples: "user:*", "course:123:*"
   */
  async invalidatePattern(pattern: string): Promise<void> {
    const redis = this.redis;
    if (!redis) {
      // Memory cache doesn't support patterns, clear all
      this.memoryCache.clear();
      return;
    }

    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.error('Cache invalidatePattern error:', error);
    }
  }

  /**
   * Check if a key exists in cache.
   */
  async exists(key: string): Promise<boolean> {
    const redis = this.redis;
    if (redis) {
      try {
        return (await redis.exists(key)) === 1;
      } catch (error) {
        console.error('Cache exists error:', error);
        return false;
      }
    }

    const entry = this.memoryCache.get(key);
    return Boolean(entry && entry.expiresAt > Date.now());
  }

  /**
   * Increment a numeric value (useful for counters).
   */
  async incr(key: string, ttl?: number): Promise<number> {
    const redis = this.redis;
    if (redis) {
      try {
        const value = await redis.incr(key);
        if (ttl && value === 1) {
          await redis.expire(key, ttl);
        }
        return value;
      } catch (error) {
        console.error('Cache incr error:', error);
        return 0;
      }
    }

    // Memory cache fallback
    const entry = this.memoryCache.get(key);
    const current = typeof entry?.value === 'number' ? entry.value : 0;
    const newValue = current + 1;
    const expiresAt = ttl ? Date.now() + ttl * 1000 : Number.MAX_SAFE_INTEGER;
    this.memoryCache.set(key, { value: newValue, expiresAt });
    return newValue;
  }

  /**
   * Get multiple keys at once (Redis only, more efficient than multiple get() calls).
   */
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    const redis = this.redis;
    if (!redis) {
      return Promise.all(keys.map(k => this.get<T>(k)));
    }

    try {
      const values = await redis.mget(...keys);
      return values.map((v: string | null) => v ? JSON.parse(v) : null);
    } catch (error) {
      console.error('Cache mget error:', error);
      return keys.map(() => null);
    }
  }

  /**
   * Cleanup and stop background tasks.
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.memoryCache.clear();
  }
}

export const cache = new CacheService();

// Cache key builders for consistency
export const cacheKeys = {
  user: (id: string) => `user:${id}`,
  userProfile: (id: string) => `user:${id}:profile`,
  course: (id: string) => `course:${id}`,
  courseCatalog: (filters?: string) => `courses:catalog${filters ? `:${filters}` : ''}`,
  testConfig: (courseId: string) => `test:config:${courseId}`,
  leaderboard: (courseId?: string) => `leaderboard${courseId ? `:${courseId}` : ':global'}`,
  categories: () => 'categories:all',
  enrollment: (userId: string, courseId: string) => `enrollment:${userId}:${courseId}`,
  progress: (userId: string, courseId: string) => `progress:${userId}:${courseId}`,
};
