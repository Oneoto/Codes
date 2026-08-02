/**
 * GET /api/seller/storefront/analytics
 * -------------------------------------
 * Returns view + scan counts and last-N days breakdown for the authenticated
 * manufacturer's own storefront, plus per-poster breakdown for the printed-QR
 * campaign leaderboard. Auth: manufacturer only.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getStorefrontAnalytics, getPosterBreakdown } from '@/lib/store/analytics-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') return json({ ok: false, error: 'Manufacturer only.' }, 403)

  const url = new URL(request.url)
  const days = Math.max(1, Math.min(90, Number(url.searchParams.get('days')) || 7))

  const [core, posters] = await Promise.all([
    getStorefrontAnalytics(s.userId, days),
    getPosterBreakdown(s.userId),
  ])
  return json({ ok: true, ...core, days, posters })
}
