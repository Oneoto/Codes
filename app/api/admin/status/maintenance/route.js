import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { listMaintenance, createMaintenance, SERVICE_CATALOGUE } from '@/lib/health/health-service'
import { logAdmin } from '@/lib/audit/audit-service'

async function guard() {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return { ok: false, err: json({ ok: false, error: 'Admin only.' }, 403) }
  return { ok: true, session: s }
}

export async function GET(request) {
  const g = await guard(); if (!g.ok) return g.err
  const url = new URL(request.url)
  const items = await listMaintenance({
    state: url.searchParams.get('state') || 'all',
    limit: url.searchParams.get('limit') || 100,
  })
  return json({ ok: true, items, services: SERVICE_CATALOGUE })
}

export async function POST(request) {
  const g = await guard(); if (!g.ok) return g.err
  const body = await readJson(request)
  const r = await createMaintenance(body, { adminId: g.session.userId })
  if (r?.ok) logAdmin({ actor: g.session, action: 'admin.status.maintenance.create', entity: 'maintenance', entityId: r.maintenance?.id,
    summary: `Scheduled maintenance "${(body?.title || '').slice(0, 80)}".`,
    after: { title: body?.title, startsAt: body?.startsAt, endsAt: body?.endsAt, services: body?.services }, req: request })
  return json(r, r.ok ? 200 : 400)
}
