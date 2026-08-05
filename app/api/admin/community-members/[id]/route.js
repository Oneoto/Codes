import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { getCommunityMemberAdmin } from '@/lib/community/community-service'

export async function GET(_request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const d = await getCommunityMemberAdmin(p.id)
  if (!d) return json({ ok: false, error: 'Community member not found.' }, 404)
  return json({ ok: true, member: d })
}
