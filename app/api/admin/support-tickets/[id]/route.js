/**
 * PATCH  /api/admin/support-tickets/[id]  body { status?, adminNote? }
 * DELETE /api/admin/support-tickets/[id]
 * --------------------------------------------------------------------
 * Admin-only. Update status or add an internal admin note. Both actions are
 * captured in the Activity Audit Log.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { updateTicket, deleteTicket } from '@/lib/support/support-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function PATCH(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  let body = {}
  try { body = await request.json() } catch {}
  const r = await updateTicket(p.id, body)
  if (!r.ok) return json(r, 404)

  logAdmin({
    actor: s, action: 'admin.support_ticket.update',
    entity: 'support_ticket', entityId: p.id,
    summary: `Support ticket ${p.id.slice(0, 8)} → ${r.after.status}${body.adminNote ? ' (+ note)' : ''}.`,
    before: { status: r.before.status, adminNote: r.before.adminNote },
    after:  { status: r.after.status,  adminNote: r.after.adminNote },
    req: request,
  })
  return json({ ok: true, ticket: r.after })
}

export async function DELETE(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const r = await deleteTicket(p.id)
  if (!r.ok) return json(r, 404)
  logAdmin({
    actor: s, action: 'admin.support_ticket.delete',
    entity: 'support_ticket', entityId: p.id,
    summary: `Deleted support ticket ${p.id.slice(0, 8)}.`,
    req: request,
  })
  return json({ ok: true })
}
