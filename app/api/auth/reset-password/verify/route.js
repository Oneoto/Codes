import { json } from '@/lib/api/helpers'
import { verifyPasswordResetToken } from '@/lib/auth/password-reset-service'

export async function GET(request) {
  const url = new URL(request.url)
  const token = url.searchParams.get('token') || ''
  const r = await verifyPasswordResetToken(token)
  return json(r, r.ok ? 200 : 400)
}
