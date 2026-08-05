import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { listCommunityMembersAdmin } from '@/lib/community/community-service'

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const url = new URL(request.url)
  const r = await listCommunityMembersAdmin({
    status:          url.searchParams.get('status')          || 'all',
    q:               url.searchParams.get('q')               || '',
    memberType:      url.searchParams.get('memberType')      || '',
    primaryInterest: url.searchParams.get('primaryInterest') || '',
    city:            url.searchParams.get('city')            || '',
    state:           url.searchParams.get('state')           || '',
    from:            url.searchParams.get('from')            || '',
    to:              url.searchParams.get('to')              || '',
    limit:           url.searchParams.get('limit')           || 100,
  })
  return json({ ok: true, ...r })
}
