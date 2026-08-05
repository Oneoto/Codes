import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { getWarehouseInquiryAdmin } from '@/lib/warehouse/warehouse-service'

export async function GET(_request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const inquiry = await getWarehouseInquiryAdmin(p.id)
  if (!inquiry) return json({ ok: false, error: 'Inquiry not found.' }, 404)
  return json({ ok: true, inquiry })
}
