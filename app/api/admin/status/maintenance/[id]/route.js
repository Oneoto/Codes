import { json, readJson } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { updateMaintenance, deleteMaintenance } from '@/lib/health/health-service'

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
  return json(r, r.ok ? 200 : 400)
}

export async function DELETE(_request, { params }) {
  const g = await guard(); if (!g.ok) return g.err
  const p = await params
  const r = await deleteMaintenance(p.id)
  return json(r, r.ok ? 200 : 400)
}
