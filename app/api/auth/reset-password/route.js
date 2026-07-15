import { json, readJson } from '@/lib/api/helpers'
import { resetPasswordLimiter } from '@/lib/utils/rate-limit'
import { consumePasswordResetToken } from '@/lib/auth/password-reset-service'

export async function POST(request) {
  const body = await readJson(request)
  const rl = resetPasswordLimiter.check(request)
  if (!rl.ok) {
    return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
  }
  const r = await consumePasswordResetToken(body?.token, body?.password)
  if (!r.ok) return json({ ok: false, code: r.code, error: r.error }, 400)
  return json({ ok: true, message: 'Password updated. You can now sign in with your new password.' })
}
