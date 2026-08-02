/**
 * GET /api/admin/audit-log
 * ------------------------
 * Super-admin only. Paginated feed of every sensitive admin action.
 *
 * Query:
 *   ?page=1&limit=50
 *   ?action=admin.user.status_change
 *   ?actorId=<uuid>
 *   ?entity=user|product|order|...
 *   ?from=2026-01-01&to=2026-02-01
 *   ?q=<free-text>
 *
 * Response: { ok, items, total, page, limit, actions }
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { listAdminAuditLogs, listAuditActions } from '@/lib/audit/audit-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

  const url = new URL(request.url)
  const page  = Math.max(1, Number(url.searchParams.get('page'))  || 1)
  const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit')) || 50))
  const action   = url.searchParams.get('action')   || undefined
  const actorId  = url.searchParams.get('actorId')  || undefined
  const entity   = url.searchParams.get('entity')   || undefined
  const from     = url.searchParams.get('from')     || undefined
  const to       = url.searchParams.get('to')       || undefined
  const q        = url.searchParams.get('q')        || undefined

  const [{ items, total }, actions] = await Promise.all([
    listAdminAuditLogs({ page, limit, action, actorId, entity, from, to, q }),
    listAuditActions(),
  ])

  return json({ ok: true, items, total, page, limit, actions })
}
