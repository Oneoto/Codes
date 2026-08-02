import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { updateMaintenance, deleteMaintenance } from '@/lib/health/health-service'
import { logAdmin } from '@/lib/audit/audit-service'

async function guard() {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return { ok: false, err: json({ ok: false, error: 'Admin only.' }, 403) }
  return { ok: true, session: s }
}

export async function PATCH(request, { params }) {
  const g = await guard(); if (!g.ok) return g.err
  const p = await params
  const body = await readJson(request)
  const r = await updateMaintenance(p.id, body, { adminId: g.session.userId })
  if (r?.ok) logAdmin({ actor: g.session, action: 'admin.status.maintenance.update', entity: 'maintenance', entityId: p.id,
    summary: `Updated maintenance ${p.id.slice(0, 8)}${body?.state ? ` → ${body.state}` : ''}.`,
    after: body || {}, req: request })
  return json(r, r.ok ? 200 : 400)
}

export async function DELETE(request, { params }) {
  const g = await guard(); if (!g.ok) return g.err
  const p = await params
  const r = await deleteMaintenance(p.id)
  if (r?.ok) logAdmin({ actor: g.session, action: 'admin.status.maintenance.delete', entity: 'maintenance', entityId: p.id,
    summary: `Deleted maintenance ${p.id.slice(0, 8)}.`, req: request })
  return json(r, r.ok ? 200 : 400)
}
