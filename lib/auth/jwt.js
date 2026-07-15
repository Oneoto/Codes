/**
 * JWT helpers using jose (Web Crypto). Works in Node and Edge runtimes.
 * Access token: 15 min. Refresh token: 30 days (7 days if "Remember Me" is off).
 *
 * SEC: every token now carries a unique `jti` (JWT ID). Combined with the
 * server-side denylist in token-revocation.js this gives us true server-side
 * revocation (logout / admin force-logout / password reset).
 */
import { SignJWT, jwtVerify } from 'jose'
import { randomUUID } from 'crypto'

const ALG = 'HS256'
const ISSUER = 'procur'
const AUDIENCE = 'procur-app'

function getKey() {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error('AUTH_SECRET is not configured')
  return new TextEncoder().encode(secret)
}

export async function signAccessToken(payload, ttlSec = 15 * 60) {
  return new SignJWT({ ...payload, type: 'access' })
    .setProtectedHeader({ alg: ALG })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(getKey())
}

export async function signRefreshToken(payload, ttlSec = 30 * 24 * 60 * 60) {
  return new SignJWT({ ...payload, type: 'refresh' })
    .setProtectedHeader({ alg: ALG })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(getKey())
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getKey(), { issuer: ISSUER, audience: AUDIENCE })
    return payload
  } catch { return null }
}
