import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { listWarehouseInquiriesAdmin } from '@/lib/warehouse/warehouse-service'

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)
  const url = new URL(request.url)
  const r = await listWarehouseInquiriesAdmin({
    status: url.searchParams.get('status') || 'all',
    q: url.searchParams.get('q') || '',
    limit: url.searchParams.get('limit') || 100,
  })
  return json({ ok: true, ...r })
}
