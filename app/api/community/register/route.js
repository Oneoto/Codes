import { json, readJson, clientIp } from '@/lib/api/helpers'
import { createRateLimiter } from '@/lib/utils/rate-limit'
import { createCommunityMember } from '@/lib/community/community-service'

// 6 submissions per hour per IP is more than enough for a landing form.
const communityFormLimiter = createRateLimiter({ name: 'community-form', windowMs: 3600_000, max: 6 })

export async function POST(request) {
  const rl = communityFormLimiter.check(request)
  if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)

  const body = await readJson(request)
  const userAgent = request.headers.get('user-agent') || ''
  const r = await createCommunityMember(body, { ip: clientIp(request), userAgent })

  if (!r.ok) {
    if (r.code === 'RATE_LIMITED') return json(r, 429)
    if (r.code === 'DUPLICATE')    return json(r, 409)
    return json(r, 400)
  }
  return json(r)
}
