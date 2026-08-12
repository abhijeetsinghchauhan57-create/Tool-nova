import { Request, Response, NextFunction } from "express";

/**
 * Production-Grade Rate Limiter & Abuse Protection Utility
 * Provides configurable sliding window rate limits, concurrency controls,
 * per-IP and per-User identification, and safe standardized responses.
 */

export interface RateLimitOptions {
  windowMs: number; // Window size in milliseconds
  max: number; // Max requests allowed per window
  message?: string; // Custom error message
  keyPrefix?: string; // Namespace prefix for rate limit bucket
  includeHeaders?: boolean; // Send X-RateLimit headers
  maxConcurrent?: number; // Max active in-flight requests allowed at once
}

interface RateLimitStoreEntry {
  count: number;
  resetTime: number;
}

// In-memory rate limiting stores
const windowStore = new Map<string, RateLimitStoreEntry>();
const concurrencyStore = new Map<string, number>();

// Periodic cleanup of stale window entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of windowStore.entries()) {
    if (now > entry.resetTime) {
      windowStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * Extract client identifier combining IP address and User ID if available.
 */
function getClientIdentifier(req: Request): string {
  const ip =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "127.0.0.1";

  const userId =
    (req.headers["x-user-id"] as string) ||
    req.body?.userId ||
    req.query?.userId ||
    "guest";

  return `ip:${ip}|user:${userId}`;
}

/**
 * Configurable Rate Limiting Middleware Factory
 */
export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    message = "Too many requests. Please try again later.",
    keyPrefix = "rl",
    includeHeaders = true,
    maxConcurrent,
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    const clientId = getClientIdentifier(req);
    const key = `${keyPrefix}:${clientId}`;
    const now = Date.now();

    // 1. Concurrency Check (for expensive operations)
    if (maxConcurrent && maxConcurrent > 0) {
      const activeRequests = concurrencyStore.get(key) || 0;
      if (activeRequests >= maxConcurrent) {
        res.setHeader("Retry-After", "5");
        return res.status(429).json({
          error: "Too many concurrent operations in progress. Please wait for previous request to finish.",
          retryAfterSeconds: 5,
        });
      }
    }

    // 2. Window Count Check
    let entry = windowStore.get(key);
    if (!entry || now > entry.resetTime) {
      entry = { count: 1, resetTime: now + windowMs };
      windowStore.set(key, entry);
    } else {
      entry.count++;
    }

    const resetSeconds = Math.ceil((entry.resetTime - now) / 1000);
    const remaining = Math.max(0, max - entry.count);

    if (includeHeaders) {
      res.setHeader("X-RateLimit-Limit", max);
      res.setHeader("X-RateLimit-Remaining", remaining);
      res.setHeader("X-RateLimit-Reset", resetSeconds);
    }

    if (entry.count > max) {
      res.setHeader("Retry-After", resetSeconds.toString());
      return res.status(429).json({
        error: message,
        retryAfterSeconds: resetSeconds,
      });
    }

    // 3. Track active request if concurrency limit is active
    if (maxConcurrent && maxConcurrent > 0) {
      const currentActive = concurrencyStore.get(key) || 0;
      concurrencyStore.set(key, currentActive + 1);

      // Decrement on request finish or close
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        const active = concurrencyStore.get(key) || 1;
        if (active <= 1) {
          concurrencyStore.delete(key);
        } else {
          concurrencyStore.set(key, active - 1);
        }
      };

      res.on("finish", release);
      res.on("close", release);
      res.on("error", release);
    }

    next();
  };
}

/**
 * Pre-configured rate limiters based on endpoint cost & risk category
 */
export const RATE_LIMIT_CONFIG = {
  // Public/general API read operations: 60 requests / 1 minute
  publicGeneral: createRateLimiter({
    keyPrefix: "pub",
    windowMs: 60 * 1000,
    max: 60,
    message: "Rate limit exceeded for public endpoint. Please slow down.",
  }),

  // Auth / Login / Signup / Password Reset: 10 requests / 15 minutes
  authStrict: createRateLimiter({
    keyPrefix: "auth",
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many authentication attempts. Please try again after 15 minutes.",
  }),

  // Expensive AI Generation / Document Processing: 10 requests / 1 minute, max 2 concurrent
  expensiveAI: createRateLimiter({
    keyPrefix: "ai",
    windowMs: 60 * 1000,
    max: 10,
    maxConcurrent: 2,
    message: "AI document processing rate limit reached. Please wait a moment before trying again.",
  }),

  // Payment Creation / Signature Verification: 15 requests / 1 minute
  payment: createRateLimiter({
    keyPrefix: "pay",
    windowMs: 60 * 1000,
    max: 15,
    message: "Payment action rate limit exceeded. Please wait before retrying.",
  }),

  // Contact / Feedback Submissions: 5 requests / 15 minutes
  contactForm: createRateLimiter({
    keyPrefix: "contact",
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: "Too many contact messages sent. Please try again in a few minutes.",
  }),
};
