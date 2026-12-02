/**
 * In-memory sliding window rate limiter and IP helper for security-sensitive endpoints
 * (e.g. Forgot Password and Reset Password).
 */

const stores = new Map();

/**
 * Extract best-effort client IP from Next.js request headers.
 *
 * @param {Request} request
 * @returns {string}
 */
export function getClientIp(request) {
  if (!request || typeof request.headers?.get !== 'function') return 'unknown';
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    return xff.split(',')[0].trim() || 'unknown';
  }
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'unknown'
  );
}

/**
 * Evaluate and record a rate-limited action within a fixed/sliding window.
 *
 * @param {string} namespace - Unique bucket namespace (e.g. 'forgot_password')
 * @param {string} key - Rate limit key (e.g. client IP)
 * @param {number} maxRequests - Allowed attempts per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {{ allowed: boolean, remaining: number, retryAfterSeconds: number }}
 */
export function checkRateLimit(namespace, key, maxRequests = 5, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const bucketKey = `${namespace}:${key || 'unknown'}`;

  let entry = stores.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
  }

  entry.count += 1;
  stores.set(bucketKey, entry);

  // Opportunistic cleanup so store never grows unbounded
  if (stores.size > 5000) {
    for (const [k, v] of stores.entries()) {
      if (v.resetAt <= now) stores.delete(k);
    }
  }

  const remaining = Math.max(0, maxRequests - entry.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  return {
    allowed: entry.count <= maxRequests,
    remaining,
    retryAfterSeconds,
  };
}
