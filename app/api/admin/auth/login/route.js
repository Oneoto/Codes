import { json, readJson } from '@/lib/api/helpers'
import { ensureSuperAdmin } from '@/lib/auth/seed-admin'
import { verifyCredentials, isLockedOut, recordLoginAttempt } from '@/lib/auth/users'
import { issueSession } from '@/lib/auth/session'
import { logAdmin } from '@/lib/audit/audit-service'

export async function POST(request) {
  await ensureSuperAdmin()  // self-heal on first attempt
  const body = await readJson(request)
  const { username, password, remember } = body
  if (!username || !password) {
    return json({ ok: false, error: 'Username and password are required.' }, 400)
  }
  const key = `admin:${String(username).toLowerCase()}`
  if (await isLockedOut(key)) {
    // Audit: locked-out login attempt.
    logAdmin({
      actor: { username, role: 'admin' },
      action: 'admin.login.locked',
      status: 'failure',
      summary: `Locked out — too many failed attempts for "${username}".`,
      req: request,
    })
    return json({ ok: false, code: 'LOCKED', error: 'Too many failed attempts. Try again in 15 minutes.' }, 429)
  }
  const user = await verifyCredentials(username, password)
  if (!user || (user.role !== 'admin' && user.role !== 'sub_admin')) {
    const r = await recordLoginAttempt(key, false)
    // Audit: failed admin login. We deliberately store the attempted username
    // (not the password) so the feed can flag brute-force patterns.
    logAdmin({
      actor: { username, role: user?.role || 'unknown' },
      action: 'admin.login.failed',
      status: 'failure',
      summary: `Failed admin login for "${username}"${r.locked ? ' (now locked out)' : ''}.`,
      meta: { locked: !!r.locked, attemptedRole: user?.role || null },
      req: request,
    })
    return json({ ok: false, error: r.locked ? 'Too many failed attempts. Try again in 15 minutes.' : 'Invalid admin credentials.' }, r.locked ? 429 : 401)
  }
  // Sub-admins can be deactivated by the super admin. Refuse login while
  // status !== 'active' — matches the general users flow.
  if (user.role === 'sub_admin' && user.status && user.status !== 'active') {
    return json({ ok: false, error: 'This sub-admin account has been deactivated. Please contact the Super Admin.' }, 403)
  }
  await recordLoginAttempt(key, true)
  // Audit: successful admin login.
  logAdmin({
    actor: { userId: user.id, name: user.name, email: user.email, username: user.username, role: user.role },
    action: user.role === 'sub_admin' ? 'sub_admin.login.success' : 'admin.login.success',
    summary: `${user.name || user.username || 'Admin'} signed in to the console (${user.role}).`,
    req: request,
  })
  const res = json({ ok: true, user })
  return issueSession(res, user, { remember: !!remember })
}
