import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { getCreatorAdmin } from '@/lib/creators/creator-service'

export async function GET(_request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const creator = await getCreatorAdmin(p.id)
  if (!creator) return json({ ok: false, error: 'Creator not found.' }, 404)
  return json({ ok: true, creator })
}
