/**
 * POST /api/admin/seller-orders/[id]/deliver
 * ------------------------------------------
 * Admin-only. Transitions a `dispatched` seller order to `delivered`.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { adminMarkDelivered } from '@/lib/orders/seller-orders-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)

  const { id } = await params
  const r = await adminMarkDelivered({ id, actor: { userId: s.userId, name: s.name, email: s.email } })

  if (!r.ok) {
    const status = r.code === 'NOT_FOUND' ? 404 : 400
    return json(r, status)
  }

  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'admin.seller_order.deliver',
    entity: 'seller_order',
    entityId: id,
    summary: `Marked ${r.order.sellerOrderNumber} delivered`,
    req: request,
  }).catch(() => {})

  return json(r)
}
