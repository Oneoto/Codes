import { json, readJson } from '@/lib/api/helpers'
import { verifyCredentials, isLockedOut, recordLoginAttempt } from '@/lib/auth/users'
import { issueSession } from '@/lib/auth/session'

export async function POST(request) {
  const body = await readJson(request)
  const { email, username, password, remember } = body
  const identifier = email || username
  if (!identifier || !password) {
    return json({ ok: false, error: 'Email/username and password are required.' }, 400)
  }
  const key = `id:${String(identifier).toLowerCase()}`
  if (await isLockedOut(key)) {
    return json({ ok: false, code: 'LOCKED', error: 'Too many failed attempts. Try again in 15 minutes.' }, 429)
  }
  const user = await verifyCredentials(identifier, password)
  if (!user) {
    const r = await recordLoginAttempt(key, false)
    return json({ ok: false, error: r.locked ? 'Too many failed attempts. Try again in 15 minutes.' : 'Invalid credentials.' }, r.locked ? 429 : 401)
  }
  await recordLoginAttempt(key, true)
  const res = json({ ok: true, user })
  return issueSession(res, user, { remember: !!remember })
}
