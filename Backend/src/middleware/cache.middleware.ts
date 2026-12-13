import { Request, Response, NextFunction } from 'express';
import { cache } from '../lib/cache';
import { AuthRequest } from './auth.middleware';

export interface CacheOptions {
  /** Cache TTL in seconds */
  ttl: number;
  /** Custom cache key generator. Defaults to URL-based key */
  keyFn?: (req: Request) => string;
  /** Include user ID in cache key for user-specific caching */
  userSpecific?: boolean;
  /** Skip cache based on request (e.g., skip if user is admin) */
  skipIf?: (req: AuthRequest) => boolean;
  /** Custom cache tags for easier invalidation */
  tags?: string[];
}

/**
 * Caching middleware for GET requests.
 * 
 * @example
 * router.get('/courses', cacheMiddleware({ ttl: 300 }), handler);
 * router.get('/user/profile', cacheMiddleware({ ttl: 600, userSpecific: true }), handler);
 */
export const cacheMiddleware = (options: CacheOptions) => {
  const { ttl, keyFn, userSpecific, skipIf, tags = [] } = options;

  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') return next();

    // Skip cache if condition met
    if (skipIf && skipIf(req)) return next();

    // Build cache key
    let cacheKey: string;
    if (keyFn) {
      cacheKey = keyFn(req);
    } else {
      const base = `api:${req.originalUrl || req.url}`;
      cacheKey = userSpecific && req.user?.userId 
        ? `${base}:user:${req.user.userId}`
        : base;
    }

    // Try to get from cache
    try {
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Key', cacheKey);
        return res.json(cached);
      }
    } catch (error) {
      console.error('Cache read error:', error);
      // Continue without cache on error
    }

    // Intercept JSON response to cache it
    const originalJson = res.json.bind(res);
    let responseCached = false;

    res.json = function(data: unknown) {
      if (!responseCached && res.statusCode === 200) {
        responseCached = true;
        // Cache in background
        cache.set(cacheKey, data, ttl).catch(err => {
          console.error('Cache write error:', err);
        });

        // Store tags for easier invalidation
        if (tags.length > 0) {
          Promise.all(
            tags.map(tag => cache.set(`tag:${tag}:${cacheKey}`, '1', ttl))
          ).catch(err => console.error('Cache tag error:', err));
        }
      }

      res.setHeader('X-Cache', 'MISS');
      res.setHeader('X-Cache-Key', cacheKey);
      return originalJson(data);
    };

    next();
  };
};

/**
 * Invalidate cache by key pattern or tags.
 * 
 * @example
 * await invalidateCache({ pattern: 'api:/courses*' });
 * await invalidateCache({ tags: ['courses'] });
 */
export const invalidateCache = async (
  options: { pattern?: string; tags?: string[]; keys?: string[] }
): Promise<void> => {
  const { pattern, tags = [], keys = [] } = options;

  const promises: Promise<void>[] = [];

  if (pattern) {
    promises.push(cache.invalidatePattern(pattern));
  }

  if (tags.length > 0) {
    for (const tag of tags) {
      promises.push(cache.invalidatePattern(`tag:${tag}:*`));
    }
  }

  if (keys.length > 0) {
    promises.push(
      ...keys.map(key => cache.del(key))
    );
  }

  await Promise.all(promises);
};

/**
 * Decorator for caching function results.
 * 
 * @example
 * const getCourses = cached(
 *   async () => prisma.course.findMany(),
 *   'courses:all',
 *   300
 * );
 */
export const cached = <T>(
  fn: () => Promise<T>,
  key: string,
  ttl: number
): Promise<T> => {
  return cache.get<T>(key).then(async cached => {
    if (cached !== null) return cached;
    const result = await fn();
    await cache.set(key, result, ttl);
    return result;
  });
};
