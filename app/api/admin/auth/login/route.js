import { json, readJson } from '@/lib/api/helpers'
import { ensureSuperAdmin } from '@/lib/auth/seed-admin'
import { verifyCredentials, isLockedOut, recordLoginAttempt } from '@/lib/auth/users'
import { issueSession } from '@/lib/auth/session'

export async function POST(request) {
  await ensureSuperAdmin()  // self-heal on first attempt
  const body = await readJson(request)
  const { username, password, remember } = body
  if (!username || !password) {
    return json({ ok: false, error: 'Username and password are required.' }, 400)
  }
  const key = `admin:${String(username).toLowerCase()}`
  if (await isLockedOut(key)) {
    return json({ ok: false, code: 'LOCKED', error: 'Too many failed attempts. Try again in 15 minutes.' }, 429)
  }
  const user = await verifyCredentials(username, password)
  if (!user || user.role !== 'admin') {
    const r = await recordLoginAttempt(key, false)
    return json({ ok: false, error: r.locked ? 'Too many failed attempts. Try again in 15 minutes.' : 'Invalid admin credentials.' }, r.locked ? 429 : 401)
  }
  await recordLoginAttempt(key, true)
  const res = json({ ok: true, user })
  return issueSession(res, user, { remember: !!remember })
}
