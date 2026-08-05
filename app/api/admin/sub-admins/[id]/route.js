/**
 * GET    /api/admin/sub-admins/[id]    — fetch one sub-admin.
 * PATCH  /api/admin/sub-admins/[id]    — update name/email/status/password.
 * DELETE /api/admin/sub-admins/[id]    — remove the sub-admin entirely.
 *
 * SUPER-ADMIN ONLY.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isSuperAdmin } from '@/lib/auth/authz'
import { getSubAdmin, updateSubAdmin, deleteSubAdmin } from '@/lib/auth/sub-admin-service'
import { revokeAllTokensForUser } from '@/lib/auth/token-revocation'
import { logAdmin } from '@/lib/audit/audit-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

async function ensureSuper(request) {
  const s = await getSessionFromCookies()
  if (!s) return { s: null, err: json({ ok: false, error: 'Not authenticated.' }, 401) }
  if (!isSuperAdmin(s)) return { s, err: json({ ok: false, error: 'Only the Super Admin can manage sub-admins.' }, 403) }
  return { s, err: null }
}

export async function GET(request, { params }) {
  const { err } = await ensureSuper(request); if (err) return err
  const { id } = await params
  const sub = await getSubAdmin(id)
  if (!sub) return json({ ok: false, code: 'NOT_FOUND', error: 'Sub-admin not found.' }, 404)
  return json({ ok: true, subAdmin: sub })
}

export async function PATCH(request, { params }) {
  const { s, err } = await ensureSuper(request); if (err) return err
  const { id } = await params
  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400) }

  const r = await updateSubAdmin(id, body || {})
  if (!r.ok) {
    const st = r.code === 'NOT_FOUND' ? 404 : r.code === 'EMAIL_EXISTS' ? 409 : 400
    return json(r, st)
  }

  // If the super admin reset the password or suspended the account, kill
  // every existing session so the sub-admin is forced to reauthenticate.
  if (body?.password || body?.status === 'suspended') {
    try { await revokeAllTokensForUser(id, 'sub_admin_updated') } catch { /* best effort */ }
  }

  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'admin.sub_admin.update',
    entity: 'user',
    entityId: id,
    summary: `Updated sub-admin @${r.subAdmin.username} (${
      body?.password ? 'password reset, ' : ''
    }${
      body?.status ? 'status → ' + body.status : ''
    }${
      body?.name || body?.email ? 'profile edited' : ''
    }).`,
    meta: { changedFields: Object.keys(body || {}) },
    req: request,
  }).catch(() => {})

  return json(r)
}

export async function DELETE(request, { params }) {
  const { s, err } = await ensureSuper(request); if (err) return err
  const { id } = await params

  const before = await getSubAdmin(id)
  const r = await deleteSubAdmin(id)
  if (!r.ok) return json(r, r.code === 'NOT_FOUND' ? 404 : 400)

  try { await revokeAllTokensForUser(id, 'sub_admin_deleted') } catch { /* best effort */ }

  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'admin.sub_admin.delete',
    entity: 'user',
    entityId: id,
    summary: `Deleted sub-admin @${before?.username || id.slice(0, 8)}.`,
    before: { username: before?.username, name: before?.name },
    req: request,
  }).catch(() => {})

  return json({ ok: true })
}
