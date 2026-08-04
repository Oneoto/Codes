/**
 * POST /api/auth/forgot-password
 * ------------------------------
 * Public. Takes { email }, issues a secure hashed reset token, emails the
 * reset link via Resend. Always returns 200/ok=true regardless of whether
 * the email exists  — email-enumeration guard.
 *
 * Delegates all logic (token gen, hashing, email dispatch, enumeration
 * safety) to /lib/auth/password-reset-service.js which is the single source
 * of truth for the reset flow (also used by /reset-password/verify).
 */
import { NextResponse } from 'next/server'
import { createPasswordResetToken } from '@/lib/auth/password-reset-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

function clientIp(request) {
  const xf = request.headers.get('x-forwarded-for') || ''
  return xf.split(',')[0].trim() || request.headers.get('x-real-ip') || null
}

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return json({ ok: true }) }
  const email = body?.email
  // Enumeration guard: always return ok:true even for obviously bad input.
  if (!email || typeof email !== 'string') return json({ ok: true })

  try {
    const result = await createPasswordResetToken(email, {
      ip: clientIp(request),
      userAgent: request.headers.get('user-agent') || '',
    })
    // Return the result which may include __devToken for testing
    return json(result)
  } catch {
    // Even on internal failure we do not surface it to the caller — the UX
    // is intentionally identical for all inputs.
  }
  return json({ ok: true })
}
