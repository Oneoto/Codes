/**
 * GET  /api/admin/support-tickets            — list w/ filters, counts
 * ------------------------------------------------------------------
 * Admin-only. Query: ?page=1&limit=50&status=open&q=<free text>
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { listTickets } from '@/lib/support/support-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const url = new URL(request.url)
  const page   = Math.max(1, Number(url.searchParams.get('page')) || 1)
  const limit  = Math.max(1, Math.min(200, Number(url.searchParams.get('limit')) || 50))
  const status = url.searchParams.get('status') || undefined
  const q      = url.searchParams.get('q')      || undefined
  const data = await listTickets({ page, limit, status, q })
  return json({ ok: true, ...data })
}
