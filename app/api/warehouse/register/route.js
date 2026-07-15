import { json, readJson, clientIp } from '@/lib/api/helpers'
import { createRateLimiter } from '@/lib/utils/rate-limit'
import { createWarehouseInquiry } from '@/lib/warehouse/warehouse-service'

// 10 submissions per hour per IP is more than enough for a landing-form.
const warehouseFormLimiter = createRateLimiter({ name: 'warehouse-form', windowMs: 3600_000, max: 10 })

export async function POST(request) {
  const rl = warehouseFormLimiter.check(request)
  if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)

  const body = await readJson(request)
  const userAgent = request.headers.get('user-agent') || ''
  const r = await createWarehouseInquiry(body, { ip: clientIp(request), userAgent })
  if (!r.ok) return json(r, 400)
  return json(r)
}
