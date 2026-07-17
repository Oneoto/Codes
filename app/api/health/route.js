import { NextResponse } from 'next/server'
import { createRateLimiter } from '@/lib/utils/rate-limit'
import { getHealthSnapshot, HEALTH_CACHE_TTL_MS } from '@/lib/health/health-service'

export const dynamic = 'force-dynamic'

// Generous limit; the page auto-refreshes every 60s per client. Server-side
// cache still absorbs bursts across the whole world.
const healthLimiter = createRateLimiter({ name: 'health', windowMs: 60_000, max: 30 })

export async function GET(request) {
  const rl = healthLimiter.check(request)
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', overallStatus: 'unknown', services: [] },
      { status: 429, headers: rl.headers }
    )
  }
  try {
    const snapshot = await getHealthSnapshot()
    return NextResponse.json(
      { ok: true, ...snapshot },
      { headers: {
          'Cache-Control': `public, max-age=15, s-maxage=${Math.floor(HEALTH_CACHE_TTL_MS / 1000)}`,
          'X-Robots-Tag': 'noindex',
        } }
    )
  } catch (err) {
    // Never leak error internals — log server-side only.
    console.error('[health] snapshot failed:', err?.message || err)
    return NextResponse.json(
      { ok: false, overallStatus: 'unknown', checkedAt: new Date().toISOString(), services: [] },
      { status: 200 }
    )
  }
}
