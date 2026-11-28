type RateLimiterOptions = {
  /** Messages allowed per key inside one window. */
  limit: number
  windowMs: number
  /** The clock, in milliseconds. Injected in tests. */
  now?: () => number
}

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number }

export type RateLimiter = {
  check(key: string): RateLimitResult
  /** How many keys are being tracked. */
  size(): number
}

/**
 * A sliding-window limiter held in memory. On a serverless host each instance
 * has its own memory, so this is a best-effort guard against a burst from one
 * address, not a guarantee across the whole deployment.
 */
export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimiterOptions): RateLimiter {
  if (!Number.isInteger(limit) || limit < 1 || !(windowMs > 0)) {
    throw new RangeError(`Expected a whole limit of at least 1 and a positive window, received ${limit} and ${windowMs}`)
  }

  const accepted = new Map<string, readonly number[]>()

  /** Drops every key whose accepted messages have all left the window. */
  const forgetExpired = (time: number) => {
    for (const [key, times] of accepted) {
      if (times.every((accepted) => time - accepted >= windowMs)) accepted.delete(key)
    }
  }

  return {
    check(key) {
      const time = now()
      forgetExpired(time)
      const recent = (accepted.get(key) ?? []).filter((accepted) => time - accepted < windowMs)

      if (recent.length >= limit) {
        const waitMs = windowMs - (time - recent[0])
        return { allowed: false, retryAfterSeconds: Math.ceil(waitMs / 1000) }
      }

      accepted.set(key, [...recent, time])
      return { allowed: true, retryAfterSeconds: 0 }
    },
    size: () => accepted.size,
  }
}
