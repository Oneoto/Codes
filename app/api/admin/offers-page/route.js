/**
 * GET / PUT /api/admin/offers-page
 * --------------------------------
 * SUPER ADMIN ONLY — reads and saves the /offers landing page configuration
 * (banners + curated products with manual offer prices).
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isSuperAdmin } from '@/lib/auth/authz'
import { getOffersConfigAdmin, saveOffersConfig } from '@/lib/offers/offers-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function GET() {
  const s = await getSessionFromCookies()
  if (!s || !isSuperAdmin(s)) return json({ ok: false, error: 'Super admin only.' }, 403)
  const config = await getOffersConfigAdmin()
  return json({ ok: true, config })
}

export async function PUT(request) {
  const s = await getSessionFromCookies()
  if (!s || !isSuperAdmin(s)) return json({ ok: false, error: 'Super admin only.' }, 403)
  const body = await request.json().catch(() => null)
  if (!body) return json({ ok: false, error: 'Invalid JSON body.' }, 400)
  const result = await saveOffersConfig(body, s)
  return json(result, result.ok ? 200 : 400)
}
