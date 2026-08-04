import { json, readJson } from '@/lib/api/helpers'
import { createUser, normalizeSelfServiceRole } from '@/lib/auth/users'
import { issueSession } from '@/lib/auth/session'

export async function POST(request) {
  const body = await readJson(request)
  const { email, password, name, role, mobile } = body
  if (!email || !password || !name) {
    return json({ ok: false, error: 'Email, password and name are required.' }, 400)
  }
  if (String(password).length < 8) {
    return json({ ok: false, error: 'Password must be at least 8 characters.' }, 400)
  }
  // SEC-001: coerce to safe self-service role. Client cannot escalate to admin.
  const safeRole = normalizeSelfServiceRole(role)
  const r = await createUser({ email, password, name, role: safeRole, mobile })
  if (!r.ok) {
    const messages = {
      EMAIL_EXISTS:  'Duplicate account found — an account with this email already exists. Please sign in instead.',
      MOBILE_EXISTS: 'Duplicate account found — this mobile number is already registered. Please sign in with mobile OTP.',
      INVALID_MOBILE: 'Please enter a valid 10-digit Indian mobile number.',
    }
    const status = r.code === 'EMAIL_EXISTS' || r.code === 'MOBILE_EXISTS' ? 409 : 400
    return json({
      ok: false,
      code: r.code,
      error: messages[r.code] || 'Unable to create account.',
    }, status)
  }
  const res = json({ ok: true, user: r.user })
  return issueSession(res, r.user, { remember: true })
}
