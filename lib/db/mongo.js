/**
 * Centralised MongoDB client — HMR-safe.
 * --------------------------------------
 * Next.js dev mode reloads modules on every source change, which nukes any
 * module-scoped `let _client` cache and leaves ORPHANED connections behind.
 * A few reloads later the pool exhausts and MongoDB starts throwing
 * `MongoNetworkError: connection N to 127.0.0.1:27017 closed`.
 *
 * The fix: stash the client on `globalThis` so it survives module reloads.
 * We also install a one-time `close` listener that resets the cache so a
 * dropped socket forces the next call to reconnect cleanly.
 */
import { MongoClient } from 'mongodb'

const KEY = '__procur_mongo_singleton__'

function makeClient() {
  const uri = process.env.MONGO_URL
  if (!uri) throw new Error('MONGO_URL is not set')
  return new MongoClient(uri, {
    // Keep the pool small in dev so an HMR loop doesn't blow past the
    // MongoDB `maxConnections` limit (default 1000, but dev clusters set it lower).
    maxPoolSize: 20,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10_000,
  })
}

async function connectAndCache() {
  const client = makeClient()
  await client.connect()

  // Wipe the cache if the connection dies so the next call reconnects.
  client.on?.('close',      () => { if (globalThis[KEY]?.client === client) globalThis[KEY] = null })
  client.on?.('serverClosed', () => { if (globalThis[KEY]?.client === client) globalThis[KEY] = null })
  client.on?.('topologyClosed', () => { if (globalThis[KEY]?.client === client) globalThis[KEY] = null })

  globalThis[KEY] = { client, connectPromise: null }
  return client
}

/** Get the shared, HMR-safe MongoClient. Always awaited. */
export async function getMongoClient() {
  const slot = globalThis[KEY]
  if (slot?.client) {
    // Sanity-check: if the topology reports closed, force reconnect.
    try {
      const t = slot.client.topology
      if (t && (t.isDestroyed?.() || t.s?.state === 'closed')) {
        globalThis[KEY] = null
      } else {
        return slot.client
      }
    } catch { return slot.client }
  }
  // Coalesce concurrent connects.
  if (slot?.connectPromise) return slot.connectPromise
  const promise = connectAndCache()
  globalThis[KEY] = { client: null, connectPromise: promise }
  return promise
}

/** Get a DB handle. Optional dbName override. Reuses one client. */
export async function getDb(dbName) {
  const client = await getMongoClient()
  return client.db(dbName || process.env.DB_NAME || 'procur')
}
