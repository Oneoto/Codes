/**
 * POST /api/admin/support-tickets/[id]/reply
 * ------------------------------------------
 * Admin-only. Append a reply to a ticket and email it to the user via Resend.
 * Body: { message: string (>=5 chars) }
 * Returns: { ok, reply, ticket }
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { addReply } from '@/lib/support/support-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  let body = {}
  try { body = await request.json() } catch {}

  const r = await addReply(p.id, {
    message:   body?.message,
    adminId:   s.userId,
    adminName: s.name || s.email || 'Procur Support',
  })
  if (!r.ok) return json(r, r.error === 'Ticket not found.' ? 404 : 400)

  logAdmin({
    actor: s,
    action: 'admin.support_ticket.reply',
    entity: 'support_ticket',
    entityId: p.id,
    summary: `Replied to ticket ${p.id.slice(0, 8)}${r.reply.emailed ? '' : ' (email delivery failed)'}.`,
    meta: {
      length: (r.reply.message || '').length,
      emailed: r.reply.emailed,
      emailError: r.reply.emailError,
    },
    req: request,
  })

  return json({ ok: true, reply: r.reply, ticket: r.ticket })
}
