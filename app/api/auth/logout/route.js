import { json } from '@/lib/api/helpers'
import { clearSession, getRawTokensFromCookies } from '@/lib/auth/session'
import { revokeToken } from '@/lib/auth/token-revocation'

export async function POST() {
  // SEC: revoke BOTH the access and refresh JWTs before clearing cookies.
  // Even if the client hoarded the tokens outside the browser, they now
  // fail the revocation check on subsequent /api/* requests.
  const { at, rt } = await getRawTokensFromCookies()
  const results = await Promise.allSettled([
    at ? revokeToken(at, 'logout') : Promise.resolve(),
    rt ? revokeToken(rt, 'logout') : Promise.resolve(),
  ])
  return clearSession(json({
    ok: true,
    revoked: results.filter((r) => r.status === 'fulfilled' && r.value?.ok).length,
  }))
}
