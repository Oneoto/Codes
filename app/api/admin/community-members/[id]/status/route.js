import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { updateCommunityMemberStatusAdmin } from '@/lib/community/community-service'
import { logAdmin } from '@/lib/audit/audit-service'

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const body = await readJson(request)
  const r = await updateCommunityMemberStatusAdmin({
    id:      p.id,
    status:  body?.status,
    note:    body?.note,
    adminId: s.userId,
  })
  if (r?.ok) logAdmin({ actor: s, action: 'admin.community.status_change', entity: 'community_member', entityId: p.id,
    summary: `Community member ${p.id.slice(0, 8)} → ${body?.status}${body?.note ? ` (${body.note})` : ''}.`,
    after: { status: body?.status, note: body?.note }, req: request })
  return json(r, r.ok ? 200 : 400)
}
