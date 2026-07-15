import { json, readJson, clientIp } from '@/lib/api/helpers'
import { forgotPasswordLimiter } from '@/lib/utils/rate-limit'
import { createPasswordResetToken } from '@/lib/auth/password-reset-service'

export async function POST(request) {
  const body = await readJson(request)
  const rl = forgotPasswordLimiter.check(request, {
    key: `fp:${String(body?.email || '').toLowerCase().trim() || 'anon'}`,
  })
  if (!rl.ok) {
    return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
  }
  const userAgent = request.headers.get('user-agent') || ''
  await createPasswordResetToken(body?.email, { ip: clientIp(request), userAgent })
  // Enumeration-safe: ALWAYS respond with a generic 200 message.
  return json({
    ok: true,
    message: 'If an account exists for that email, we\u2019ve sent a reset link. Please check your inbox (and spam folder).',
  })
}
