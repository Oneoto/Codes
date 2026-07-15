/**
 * Cookie + session helpers used by API routes.
 * Cookie names are shared with middleware.js.
 *
 * SEC: getSessionFromCookies now consults the token-revocation service so a
 * logged-out or admin-revoked JWT is refused even if the client still holds
 * the cookie. See /app/lib/auth/token-revocation.js.
 */
import { cookies } from 'next/headers'
import { MongoClient } from 'mongodb'
import { signAccessToken, signRefreshToken, verifyToken } from './jwt'
import { isTokenRevoked } from './token-revocation'

export const ACCESS_COOKIE = 'procur_at'
export const REFRESH_COOKIE = 'procur_rt'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

function cookieOpts({ maxAge, remember = false }) {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    ...(maxAge ? { maxAge } : {}),
  }
}

export async function issueSession(res, user, { remember = false } = {}) {
  const at = await signAccessToken({ sub: user.id, email: user.email, role: user.role, name: user.name })
  const rtTtl = remember ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60
  const rt = await signRefreshToken({ sub: user.id }, rtTtl)

  res.cookies.set(ACCESS_COOKIE, at, cookieOpts({ maxAge: 15 * 60 }))
  res.cookies.set(REFRESH_COOKIE, rt, cookieOpts({ maxAge: rtTtl }))
  return res
}

export function clearSession(res) {
  res.cookies.set(ACCESS_COOKIE, '', { path: '/', maxAge: 0 })
  res.cookies.set(REFRESH_COOKIE, '', { path: '/', maxAge: 0 })
  return res
}

/**
 * Read raw JWT payloads from cookies without checking revocation. Used by the
 * logout handler which needs the jti + exp to denylist BOTH tokens even if
 * they're already partially expired.
 */
export async function getRawTokensFromCookies() {
  const jar = await cookies()
  const atRaw = jar.get(ACCESS_COOKIE)?.value
  const rtRaw = jar.get(REFRESH_COOKIE)?.value
  const [at, rt] = await Promise.all([
    atRaw ? verifyToken(atRaw) : Promise.resolve(null),
    rtRaw ? verifyToken(rtRaw) : Promise.resolve(null),
  ])
  return { at, rt }
}

export async function getSessionFromCookies() {
  const jar = await cookies()
  const token = jar.get(ACCESS_COOKIE)?.value
  if (!token) return null
  const payload = await verifyToken(token)
  if (!payload || payload.type !== 'access') return null

  // SEC: reject revoked tokens. Two checks — per-jti denylist and
  // per-user cutoff (`tokensRevokedAt`).
  let user = null
  if (payload.sub) {
    try {
      const db = await getDb()
      user = await db.collection('users').findOne(
        { id: payload.sub },
        { projection: { tokensRevokedAt: 1 } },
      )
    } catch (e) { /* if DB is unreachable we fail open on the cutoff check but still hit the jti denylist */ }
  }
  if (await isTokenRevoked(payload, user)) return null

  return { userId: payload.sub, email: payload.email, role: payload.role, name: payload.name }
}

export function redirectByRole(role) {
  if (role === 'manufacturer') return '/seller/dashboard'
  if (role === 'retailer') return '/buyer/explore'
  if (role === 'admin') return '/admin/dashboard'
  return '/'
}
