/**
 * GET  /api/admin/storefronts
 * ---------------------------
 * Admin-only. Lists every manufacturer with a slug plus their featured
 * state — used by the "Featured Brands" admin console.
 *
 * Query: ?q=<search>
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { listPublicStorefronts } from '@/lib/store/slug-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)

  const url = new URL(request.url)
  const q = url.searchParams.get('q') || ''
  // Pull the top 60 — admins rarely have >60 sellers to manually curate. If we
  // need pagination later we'll bolt it on.
  const data = await listPublicStorefronts({ q, page: 1, limit: 60 })
  return json({ ok: true, ...data })
}
