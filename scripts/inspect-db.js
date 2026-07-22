// Quick DB inspection — lists all collections and their doc counts.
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
;(async () => {
  const client = new MongoClient(process.env.MONGO_URL)
  await client.connect()
  const db = client.db(process.env.DB_NAME)
  const cols = await db.listCollections().toArray()
  const rows = []
  for (const co of cols) {
    const count = await db.collection(co.name).countDocuments()
    rows.push([co.name, count])
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]))
  console.log('Collection'.padEnd(32) + 'Count')
  console.log('-'.repeat(40))
  for (const [n, c] of rows) console.log(n.padEnd(32) + c)
  await client.close()
})().catch((e) => { console.error(e); process.exit(1) })
