/**
 * Cleanup Demo/Dummy Data
 * ------------------------
 * Removes ALL business transactional documents (products, orders, RFQs,
 * bargains, notifications, warehouse inquiries, promo redemptions and
 * their friendly-number counters).  Preserves:
 *   - users (admin, super-admin, demo)
 *   - onboarding, kyc_gst_cache, kyc_audit_log
 *   - platform_settings, promo_codes, community_members
 *   - password_resets, token_denylist, otp_sessions, login_attempts
 *   - system_incidents, system_maintenance
 *
 * Usage:  node scripts/cleanup-demo-data.js
 * Flags:  --dry   → only print the plan, do not execute.
 */
const path = require('path')
const fs = require('fs')

// Manual dotenv (avoid extra install)
const envPath = path.join(__dirname, '..', '.env')
if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1')
  }
}

const { MongoClient } = require('mongodb')

const DELETE_COLLECTIONS = [
  'products',
  'orders',
  'seller_orders',
  'rfqs',
  'bargains',
  'notifications',
  'warehouse_inquiries',
  'promo_redemptions',
  'creators',
]

const RESET_COUNTERS = [
  'order_counter',
  'seller_order_counter',
  'rfq_counter',
  'bargain_counter',
]

const dryRun = process.argv.includes('--dry')

;(async () => {
  if (!process.env.MONGO_URL) {
    console.error('MONGO_URL missing from environment')
    process.exit(1)
  }
  const client = new MongoClient(process.env.MONGO_URL)
  await client.connect()
  const db = client.db(process.env.DB_NAME)

  console.log(`\nCleanup target: DB="${process.env.DB_NAME}"  URI="${process.env.MONGO_URL}"`)
  console.log(dryRun ? 'Mode:  DRY RUN (no writes)\n' : 'Mode:  EXECUTE\n')

  const before = {}
  for (const name of [...DELETE_COLLECTIONS, ...RESET_COUNTERS]) {
    before[name] = await db.collection(name).countDocuments()
  }
  console.log('BEFORE:'); console.table(before)

  if (!dryRun) {
    for (const name of DELETE_COLLECTIONS) {
      const res = await db.collection(name).deleteMany({})
      console.log(`  ✔ deleted ${res.deletedCount} docs from "${name}"`)
    }
    for (const name of RESET_COUNTERS) {
      const res = await db.collection(name).deleteMany({})
      console.log(`  ✔ reset counter "${name}" (${res.deletedCount} rows)`)
    }
  }

  const after = {}
  for (const name of [...DELETE_COLLECTIONS, ...RESET_COUNTERS]) {
    after[name] = await db.collection(name).countDocuments()
  }
  console.log('\nAFTER:'); console.table(after)

  await client.close()
  console.log('\nDone.')
})().catch((e) => { console.error(e); process.exit(1) })
