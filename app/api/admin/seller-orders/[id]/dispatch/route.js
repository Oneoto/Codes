/**
 * POST /api/admin/seller-orders/[id]/dispatch
 * -------------------------------------------
 * Admin-only. Transitions a seller order from `ready_for_dispatch` to
 * `dispatched` and stores logistics metadata (provider, tracking, doc URL).
 *
 * Body (JSON):
 *   { provider: string, trackingNumber: string, docUrl?: string,
 *     docName?: string, notes?: string }
 *
 * `provider` and `trackingNumber` are REQUIRED (per product requirements).
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { adminDispatchSellerOrder } from '@/lib/orders/seller-orders-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)

  const { id } = await params
  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400) }

  const r = await adminDispatchSellerOrder({
    id,
    actor: { userId: s.userId, name: s.name, email: s.email },
    logistics: {
      provider:       body?.provider,
      trackingNumber: body?.trackingNumber,
      docUrl:         body?.docUrl,
      docName:        body?.docName,
      notes:          body?.notes,
    },
  })

  if (!r.ok) {
    const status = r.code === 'NOT_FOUND' ? 404 : 400
    return json(r, status)
  }

  // Fire-and-forget audit log.
  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'admin.seller_order.dispatch',
    entity: 'seller_order',
    entityId: id,
    summary: `Dispatched ${r.order.sellerOrderNumber} via ${r.order.logistics?.provider} (${r.order.logistics?.trackingNumber})`,
    meta: { provider: r.order.logistics?.provider, trackingNumber: r.order.logistics?.trackingNumber, docUrl: r.order.logistics?.docUrl },
    req: request,
  }).catch(() => {})

  return json(r)
}
