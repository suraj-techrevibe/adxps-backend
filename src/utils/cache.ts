import { getConnection } from "../queues";
import { logger } from "./logger";

const DEFAULT_CACHE_TTL_SECONDS = 300;
const REDIS_COMMAND_TIMEOUT_MS = 1000;

type RedisConnection = ReturnType<typeof getConnection>;

/**
 * ioredis with `maxRetriesPerRequest: null` queues commands while the
 * connection is down instead of rejecting them, so a plain `await redis.get()`
 * would hang for as long as Redis stays offline. Skipping the cache when the
 * connection is not ready keeps read paths fail-open (live data, no wait).
 * A missing `status` (test doubles) is treated as usable.
 */
function isReady(redis: RedisConnection): boolean {
  const status = redis.status as string | undefined;
  return status === undefined || status === "ready";
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function openConnection(key: string): RedisConnection | null {
  try {
    const redis = getConnection();
    if (!isReady(redis)) {
      logger.warn(`Cache skipped for key "${key}": Redis not ready`);
      return null;
    }
    return redis;
  } catch (error: unknown) {
    logger.warn(`Cache unavailable for key "${key}":`, error);
    return null;
  }
}

export async function getOrSetCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds = DEFAULT_CACHE_TTL_SECONDS
): Promise<T> {
  const redis = openConnection(key);

  if (redis) {
    try {
      const cached = await withTimeout(
        redis.get(key),
        REDIS_COMMAND_TIMEOUT_MS,
        `cache get "${key}"`
      );
      if (cached !== null) {
        return JSON.parse(cached) as T;
      }
    } catch (error: unknown) {
      logger.warn(`Cache read failed for key "${key}":`, error);
    }
  }

  // Fetch outside the cache try/catch so a fetcher failure is never mistaken
  // for a cache failure (and never triggers a second fetch attempt).
  const fresh = await fetcher();

  if (redis) {
    try {
      await withTimeout(
        redis.set(key, JSON.stringify(fresh), "EX", ttlSeconds),
        REDIS_COMMAND_TIMEOUT_MS,
        `cache set "${key}"`
      );
    } catch (error: unknown) {
      logger.warn(`Cache write failed for key "${key}":`, error);
    }
  }

  return fresh;
}

export async function invalidateCacheByPrefix(prefix: string): Promise<void> {
  const redis = openConnection(prefix);
  if (!redis) return;

  try {
    let cursor = "0";
    do {
      const [nextCursor, keys] = await withTimeout(
        redis.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 100),
        REDIS_COMMAND_TIMEOUT_MS,
        `cache scan "${prefix}*"`
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        await withTimeout(
          redis.del(...keys),
          REDIS_COMMAND_TIMEOUT_MS,
          `cache del "${prefix}*"`
        );
      }
    } while (cursor !== "0");
  } catch (error: unknown) {
    logger.warn(`Cache invalidation failed for prefix "${prefix}":`, error);
  }
}
