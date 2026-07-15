import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { updateCreatorStatusAdmin } from '@/lib/creators/creator-service'

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const body = await readJson(request)
  const r = await updateCreatorStatusAdmin({
    id: p.id,
    status: body?.status,
    note: body?.note,
    adminId: s.userId,
  })
  return json(r, r.ok ? 200 : 400)
}
