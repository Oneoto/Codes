import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { logAdmin } from '@/lib/audit/audit-service'

async function getDb() { return _sharedGetDb() }

/**
 * POST /api/admin/reset-demo-data
 * -------------------------------
 * Wipes ALL transactional collections (products, orders, seller_orders,
 * rfqs, bargains, notifications, warehouse_inquiries, promo_redemptions,
 * creators) and resets their friendly-number counters.
 *
 * PRESERVES: users, admin/super-admin/demo accounts, onboarding, KYC
 * caches, community_members, promo_codes, platform_settings, auth tables
 * (password_resets, token_denylist, otp_sessions, login_attempts),
 * system_incidents, system_maintenance.
 *
 * Auth: super-admin only.  Body must include { confirm: "DELETE-ALL" }
 * to guard against accidental invocation.
 */

const DELETE_COLLECTIONS = [
  'products', 'orders', 'seller_orders', 'rfqs', 'bargains',
  'notifications', 'warehouse_inquiries', 'promo_redemptions', 'creators',
]
const RESET_COUNTERS = [
  'order_counter', 'seller_order_counter', 'rfq_counter', 'bargain_counter',
]

export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') {
    return json({ ok: false, error: 'Admin only.' }, 403)
  }
  let body = {}
  try { body = await request.json() } catch { body = {} }
  if (body.confirm !== 'DELETE-ALL') {
    return json({
      ok: false,
      error: 'Confirmation missing. Send { "confirm": "DELETE-ALL" } to proceed.',
    }, 400)
  }

  const db = await getDb()
  const before = {}
  const after = {}
  const targets = [...DELETE_COLLECTIONS, ...RESET_COUNTERS]

  for (const name of targets) {
    before[name] = await db.collection(name).countDocuments()
  }
  const deleted = {}
  for (const name of DELETE_COLLECTIONS) {
    const r = await db.collection(name).deleteMany({})
    deleted[name] = r.deletedCount
  }
  for (const name of RESET_COUNTERS) {
    const r = await db.collection(name).deleteMany({})
    deleted[name] = r.deletedCount
  }
  for (const name of targets) {
    after[name] = await db.collection(name).countDocuments()
  }

  logAdmin({
    actor: s,
    action: 'admin.reset_demo_data',
    entity: 'system',
    summary: `Wiped ${Object.values(deleted).reduce((a, b) => a + b, 0)} transactional docs across ${Object.keys(deleted).length} collections.`,
    before,
    after,
    meta: { deleted },
    req: request,
  })

  return json({
    ok: true,
    message: 'Demo/transactional data wiped. Admin & demo logins preserved.',
    before,
    deleted,
    after,
    triggeredBy: { id: s.userId, email: s.email, role: s.role },
    at: new Date().toISOString(),
  })
}