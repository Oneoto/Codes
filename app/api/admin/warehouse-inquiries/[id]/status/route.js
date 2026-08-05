import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { updateWarehouseInquiryStatusAdmin } from '@/lib/warehouse/warehouse-service'
import { logAdmin } from '@/lib/audit/audit-service'

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const body = await readJson(request)
  const r = await updateWarehouseInquiryStatusAdmin({
    id: p.id,
    status: body?.status,
    note: body?.note,
    adminId: s.userId,
  })
  if (r?.ok) logAdmin({ actor: s, action: 'admin.warehouse.status_change', entity: 'warehouse_inquiry', entityId: p.id,
    summary: `Warehouse inquiry ${p.id.slice(0, 8)} → ${body?.status}${body?.note ? ` (${body.note})` : ''}.`,
    after: { status: body?.status, note: body?.note }, req: request })
  return json(r, r.ok ? 200 : 400)
}
