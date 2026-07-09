/**
 * Platform Settings
 * -----------------
 * Single-doc key-value collection (`platform_settings`) with commission %,
 * markup %, and toggles. Admin can update these live; commission engine still
 * defaults to values in `/app/lib/pricing/commission.js` if the setting is not
 * present in DB (so a fresh install just works).
 */
import { MongoClient } from 'mongodb'
import { COMMISSION } from '@/lib/pricing/commission'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const KEY = 'platform'

const DEFAULTS = {
  retailerMarkupPct: COMMISSION.RETAILER_MARKUP_PCT,
  platformCommissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
  payoutWeekday: COMMISSION.PAYOUT_WEEKDAY,
  gstPct: 5,
  platformFeeInr: 49,
  handlingFeeInr: 9,
  minOrderQty: 5,
  maintenanceMode: false,
  registrationOpen: true,
}

export async function getPlatformSettings() {
  const db = await getDb()
  const row = await db.collection('platform_settings').findOne({ _id: KEY })
  const { _id, ...rest } = row || {}
  return { ...DEFAULTS, ...rest }
}

export async function updatePlatformSettings(patch) {
  const clean = {}
  for (const [k, v] of Object.entries(patch || {})) {
    if (!(k in DEFAULTS)) continue
    if (typeof DEFAULTS[k] === 'number') {
      const n = Number(v); if (!Number.isFinite(n) || n < 0) return { ok: false, error: `Invalid value for ${k}` }
      clean[k] = n
    } else if (typeof DEFAULTS[k] === 'boolean') {
      clean[k] = !!v
    }
  }
  if (Object.keys(clean).length === 0) return { ok: false, error: 'Nothing to update.' }
  clean.updatedAt = new Date()
  const db = await getDb()
  await db.collection('platform_settings').updateOne({ _id: KEY }, { $set: clean }, { upsert: true })
  return { ok: true, settings: await getPlatformSettings() }
}
