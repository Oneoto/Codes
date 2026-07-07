/**
 * Cookie + session helpers used by API routes.
 * Cookie names are shared with middleware.js.
 */
import { cookies } from 'next/headers'
import { signAccessToken, signRefreshToken, verifyToken } from './jwt'

export const ACCESS_COOKIE = 'procur_at'
export const REFRESH_COOKIE = 'procur_rt'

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

export async function getSessionFromCookies() {
  const jar = await cookies()
  const token = jar.get(ACCESS_COOKIE)?.value
  if (!token) return null
  const payload = await verifyToken(token)
  if (!payload || payload.type !== 'access') return null
  return { userId: payload.sub, email: payload.email, role: payload.role, name: payload.name }
}

export function redirectByRole(role) {
  if (role === 'manufacturer') return '/seller/dashboard'
  if (role === 'retailer') return '/buyer/explore'
  if (role === 'admin') return '/admin/dashboard'
  return '/'
}
