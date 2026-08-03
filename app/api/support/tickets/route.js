/**
 * POST /api/support/tickets
 * -------------------------
 * Public endpoint. Anyone (signed-in or anonymous) can create a ticket. Rate
 * limiting handled at the ingress layer. Returns the created ticket.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { createTicket } from '@/lib/support/support-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON.' }, 400) }
  const session = await getSessionFromCookies()
  const r = await createTicket({
    ...(body || {}),
    session,
    req: request,
  })
  return json(r, r.ok ? 201 : 400)
}
