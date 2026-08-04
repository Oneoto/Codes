/**
 * POST /api/auth/reset-password
 * -----------------------------
 * Public. Takes { token, password }. Verifies the token (hashed lookup),
 * sets a new bcrypt hash on the user, invalidates the token + siblings,
 * revokes existing JWTs, and sends a confirmation email.
 *
 * Does NOT auto-log-in — user is redirected to /login with a success flag
 * by the frontend.
 */
import { NextResponse } from 'next/server'
import { consumePasswordResetToken } from '@/lib/auth/password-reset-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'Invalid JSON body.' }, 400)
  }

  const token    = body?.token
  const password = body?.password

  if (!token || typeof token !== 'string') {
    return json({ ok: false, code: 'INVALID_TOKEN', error: 'Missing reset token.' }, 400)
  }
  if (!password || typeof password !== 'string') {
    return json({ ok: false, code: 'WEAK_PASSWORD', error: 'Password is required.' }, 400)
  }

  const r = await consumePasswordResetToken(token, password)
  if (!r.ok) {
    // Map service error codes to appropriate HTTP status.
    const status = r.code === 'EXPIRED' || r.code === 'USED' ? 410 : 400
    return json({ ok: false, code: r.code, error: r.error }, status)
  }
  return json({ ok: true })
}
