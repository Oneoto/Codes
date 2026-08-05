/**
 * GET  /api/admin/sub-admins            — list every sub-admin.
 * POST /api/admin/sub-admins            — create a new sub-admin.
 *
 * SUPER-ADMIN ONLY (role === 'admin'). Sub-admins cannot create or manage
 * other sub-admins.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isSuperAdmin } from '@/lib/auth/authz'
import { listSubAdmins, createSubAdmin } from '@/lib/auth/sub-admin-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isSuperAdmin(s)) return json({ ok: false, error: 'Only the Super Admin can view sub-admins.' }, 403)

  const url = new URL(request.url)
  const q = url.searchParams.get('q') || ''
  const subAdmins = await listSubAdmins({ q })
  return json({ ok: true, subAdmins, count: subAdmins.length })
}

export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isSuperAdmin(s)) return json({ ok: false, error: 'Only the Super Admin can create sub-admins.' }, 403)

  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400) }

  const r = await createSubAdmin(
    { username: body?.username, name: body?.name, email: body?.email, password: body?.password },
    { userId: s.userId, name: s.name, email: s.email },
  )
  if (!r.ok) return json(r, r.code === 'USERNAME_EXISTS' || r.code === 'EMAIL_EXISTS' ? 409 : 400)

  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'admin.sub_admin.create',
    entity: 'user',
    entityId: r.subAdmin.id,
    summary: `Created sub-admin @${r.subAdmin.username} (${r.subAdmin.name}).`,
    meta: { username: r.subAdmin.username, email: r.subAdmin.email || null },
    req: request,
  }).catch(() => {})

  return json(r, 201)
}
