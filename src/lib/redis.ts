/**
 * ═══════════════════════════════════════════════════════════════
 * NAVSO HEALTH - REDIS CACHING SERVICE (NEXT.JS 15)
 * Speed Engine: Sub-100ms Response Time (Practo Parity)
 * ═══════════════════════════════════════════════════════════════
 */

import { Redis } from '@upstash/redis';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface CacheOptions {
    /** Time-to-live in seconds */
    ttl?: number;
    /** Cache key prefix for namespacing */
    prefix?: string;
}

export interface CacheResult<T> {
    data: T | null;
    hit: boolean;
    age?: number;
}

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const CACHE_TTL = {
    DOCTOR_SEARCH: 300,      // 5 minutes
    DOCTOR_PROFILE: 600,     // 10 minutes
    LAB_TESTS: 1800,         // 30 minutes
    SLOTS: 60,               // 1 minute (real-time critical)
    USER_SESSION: 86400,     // 24 hours
    HEALTH_PACKAGES: 3600,   // 1 hour
} as const;

// ═══════════════════════════════════════════════════════════════
// REDIS CLIENT
// ═══════════════════════════════════════════════════════════════

const getRedisClient = (): Redis | null => {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
        console.warn('[Redis] Missing credentials - caching disabled');
        return null;
    }

    return new Redis({ url, token });
};

// Singleton instance
let redisInstance: Redis | null = null;

const getRedis = (): Redis | null => {
    if (!redisInstance) {
        redisInstance = getRedisClient();
    }
    return redisInstance;
};

// ═══════════════════════════════════════════════════════════════
// CORE CACHE OPERATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get a value from cache
 */
export async function cacheGet<T>(key: string): Promise<CacheResult<T>> {
    const redis = getRedis();
    if (!redis) return { data: null, hit: false };

    try {
        const data = await redis.get<T>(key);
        return {
            data,
            hit: data !== null,
        };
    } catch (error) {
        console.error('[Redis] GET error:', error);
        return { data: null, hit: false };
    }
}

/**
 * Set a value in cache
 */
export async function cacheSet<T>(
    key: string,
    value: T,
    options?: CacheOptions
): Promise<boolean> {
    const redis = getRedis();
    if (!redis) return false;

    try {
        if (options?.ttl) {
            await redis.set(key, value, { ex: options.ttl });
        } else {
            await redis.set(key, value);
        }
        return true;
    } catch (error) {
        console.error('[Redis] SET error:', error);
        return false;
    }
}

/**
 * Delete a value from cache
 */
export async function cacheDel(key: string): Promise<boolean> {
    const redis = getRedis();
    if (!redis) return false;

    try {
        await redis.del(key);
        return true;
    } catch (error) {
        console.error('[Redis] DEL error:', error);
        return false;
    }
}

/**
 * Invalidate all keys matching a pattern
 */
export async function cacheInvalidatePattern(pattern: string): Promise<number> {
    const redis = getRedis();
    if (!redis) return 0;

    try {
        const keys = await redis.keys(pattern);
        if (keys.length > 0) {
            await redis.del(...keys);
        }
        return keys.length;
    } catch (error) {
        console.error('[Redis] Pattern invalidation error:', error);
        return 0;
    }
}

// ═══════════════════════════════════════════════════════════════
// DOMAIN-SPECIFIC CACHING (PRACTO PARITY)
// ═══════════════════════════════════════════════════════════════

/**
 * Cache wrapper with automatic key generation
 */
export async function withCache<T>(
    keyParts: string[],
    fetcher: () => Promise<T>,
    ttl: number = CACHE_TTL.DOCTOR_SEARCH
): Promise<T> {
    const key = keyParts.join(':');

    // Try cache first
    const cached = await cacheGet<T>(key);
    if (cached.hit && cached.data !== null) {
        console.log(`[Redis] Cache HIT: ${key}`);
        return cached.data;
    }

    // Cache miss - fetch fresh data
    console.log(`[Redis] Cache MISS: ${key}`);
    const data = await fetcher();

    // Store in cache
    await cacheSet(key, data, { ttl });

    return data;
}

/**
 * Doctor search cache
 */
export const doctorCache = {
    async getSearch(query: string) {
        return cacheGet<unknown[]>(`doctor:search:${query.toLowerCase()}`);
    },

    async setSearch(query: string, results: unknown[]) {
        return cacheSet(`doctor:search:${query.toLowerCase()}`, results, {
            ttl: CACHE_TTL.DOCTOR_SEARCH
        });
    },

    async getProfile(doctorId: string) {
        return cacheGet(`doctor:profile:${doctorId}`);
    },

    async setProfile(doctorId: string, profile: unknown) {
        return cacheSet(`doctor:profile:${doctorId}`, profile, {
            ttl: CACHE_TTL.DOCTOR_PROFILE
        });
    },

    async invalidateProfile(doctorId: string) {
        return cacheDel(`doctor:profile:${doctorId}`);
    },

    async invalidateAllSearch() {
        return cacheInvalidatePattern('doctor:search:*');
    },
};

/**
 * Slots cache (short TTL due to booking conflicts)
 */
export const slotsCache = {
    async get(doctorId: string, date: string) {
        return cacheGet<unknown[]>(`slots:${doctorId}:${date}`);
    },

    async set(doctorId: string, date: string, slots: unknown[]) {
        return cacheSet(`slots:${doctorId}:${date}`, slots, {
            ttl: CACHE_TTL.SLOTS
        });
    },

    async invalidate(doctorId: string) {
        return cacheInvalidatePattern(`slots:${doctorId}:*`);
    },
};

/**
 * Rate limiting
 */
export async function checkRateLimit(
    identifier: string,
    limit: number,
    windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
    const redis = getRedis();
    if (!redis) return { allowed: true, remaining: limit };

    const key = `ratelimit:${identifier}`;

    try {
        const current = await redis.incr(key);

        if (current === 1) {
            await redis.expire(key, windowSeconds);
        }

        const remaining = Math.max(0, limit - current);
        return { allowed: current <= limit, remaining };
    } catch (error) {
        console.error('[Redis] Rate limit error:', error);
        return { allowed: true, remaining: limit };
    }
}

/**
 * Health check
 */
export async function redisHealthCheck(): Promise<boolean> {
    const redis = getRedis();
    if (!redis) return false;

    try {
        await redis.ping();
        return true;
    } catch {
        return false;
    }
}

// Export TTL constants for external use
export { CACHE_TTL };
