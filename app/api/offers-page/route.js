/**
 * GET /api/offers-page
 * --------------------
 * Public payload for the /offers landing page. Prices are included ONLY for
 * logged-in retailers (and admins previewing). Anonymous visitors get the
 * banners, product cards and discount %, but no absolute prices — same
 * privacy stance as the public /p/[slug] product page.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getPublicOffersPage } from '@/lib/offers/offers-service'

export async function GET() {
  let s = null
  try { s = await getSessionFromCookies() } catch { /* anonymous */ }
  const canSeePrice = !!s && (s.role === 'retailer' || s.role === 'admin' || s.role === 'sub_admin')
  const page = await getPublicOffersPage({ includePrices: canSeePrice })
  return NextResponse.json(
    { ok: true, canSeePrice, loggedIn: !!s, role: s?.role || null, page },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
