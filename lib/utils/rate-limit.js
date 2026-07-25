/**
 * Lightweight in-memory rate limiter.
 *
 *   const gate = createRateLimiter({ windowMs: 60_000, max: 30 })
 *   const r = gate.check(request, { key: 'user:'+session.userId })
 *   if (!r.ok) return json({ error: r.message }, 429, r.headers)
 *
 * Design notes:
 *  - Sliding-fixed-window: each key keeps { count, resetAt }. Once resetAt
 *    passes, the window rolls over.
 *  - Sub-second precision, monotonic Date.now(). Not vulnerable to time
 *    skew (we don't rely on a wall clock across nodes).
 *  - No external dependency — good enough for MVP. In a horizontally scaled
 *    prod cluster this bounds abuse per-pod; upgrade to Redis if needed.
 *  - `getKey()` defaults to the caller's IP (best-effort — CF/vercel-style
 *    `x-forwarded-for` first, then `x-real-ip`). Callers can override with
 *    the `key` option to bucket by user or route.
 *
 * We keep a hard cap on the store size so an attacker firing a million
 * unique keys doesn't blow up the process. LRU-ish eviction.
 */
const MAX_KEYS = 20_000

function pickIp(request) {
  try {
    const h = request.headers
    const xff = (h.get('x-forwarded-for') || '').split(',')[0].trim()
    if (xff) return xff
    const xreal = h.get('x-real-ip')
    if (xreal) return xreal.trim()
    const cf = h.get('cf-connecting-ip')
    if (cf) return cf.trim()
    return 'anon'
  } catch { return 'anon' }
}

export function createRateLimiter({ windowMs = 60_000, max = 30, name = 'rl' } = {}) {
  const store = new Map()  // key -> { count, resetAt }

  function evictIfFull() {
    if (store.size < MAX_KEYS) return
    // Drop oldest 5 % — cheap-and-cheerful LRU on insertion order.
    const drop = Math.ceil(MAX_KEYS * 0.05)
    let i = 0
    for (const k of store.keys()) {
      store.delete(k); i += 1
      if (i >= drop) break
    }
  }

  return {
    /**
     * @param {Request} request
     * @param {{ key?: string }} [opts]
     * @returns {{ ok: boolean, retryAfterSec: number, remaining: number, limit: number, headers: object, message?: string }}
     */
    check(request, opts = {}) {
      const now = Date.now()
      const key = String(opts.key || pickIp(request))
      const bucket = `${name}:${key}`
      let rec = store.get(bucket)
      if (!rec || rec.resetAt <= now) {
        rec = { count: 0, resetAt: now + windowMs }
        evictIfFull()
        store.set(bucket, rec)
      }
      rec.count += 1
      const remaining = Math.max(0, max - rec.count)
      const retryAfterSec = Math.max(1, Math.ceil((rec.resetAt - now) / 1000))
      const headers = {
        'X-RateLimit-Limit': String(max),
        'X-RateLimit-Remaining': String(remaining),
        'X-RateLimit-Reset': String(Math.ceil(rec.resetAt / 1000)),
      }
      if (rec.count > max) {
        return {
          ok: false,
          retryAfterSec,
          remaining: 0,
          limit: max,
          headers: { ...headers, 'Retry-After': String(retryAfterSec) },
          message: `Too many requests. Please try again in ${retryAfterSec}s.`,
        }
      }
      return { ok: true, retryAfterSec, remaining, limit: max, headers }
    },
  }
}

/* ---- Shared limiters used by paid third-party endpoints (SEC-005). ------- */
/* Numbers are conservative — enough for legitimate typing/geocoding, harsh   */
/* enough to blunt quota-drain abuse.                                         */

export const placesAutocompleteLimiter = createRateLimiter({ name: 'places-ac',  windowMs: 60_000,  max: 30 })
export const placesDetailsLimiter      = createRateLimiter({ name: 'places-dt',  windowMs: 60_000,  max: 60 })
export const verifyGstLimiter          = createRateLimiter({ name: 'verify-gst', windowMs: 3600_000, max: 10 })
/** Stricter cap for un-authenticated GST verifications from the signup page. */
export const verifyGstAnonLimiter      = createRateLimiter({ name: 'verify-gst-anon', windowMs: 3600_000, max: 5 })
// Forgot-password: 5 attempts per email OR per IP per hour. Keeps attackers
// from spamming reset emails (enumeration + DoS on Resend quota).
export const forgotPasswordLimiter     = createRateLimiter({ name: 'forgot-pwd', windowMs: 3600_000, max: 5  })
// Reset consume: guard the second step too so a stolen token isn't brute-forced.
export const resetPasswordLimiter      = createRateLimiter({ name: 'reset-pwd',  windowMs: 900_000,  max: 20 })
