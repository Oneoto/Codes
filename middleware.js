/**
 * Edge middleware. Protects role-scoped routes and redirects logged-in
 * users away from /login. Uses jose to verify the access-token cookie.
 */
import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const ACCESS_COOKIE = 'procur_at'
const ISSUER = 'procur'
const AUDIENCE = 'procur-app'

async function readSession(request) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value
  if (!token) return null
  const secret = process.env.AUTH_SECRET
  if (!secret) return null
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { issuer: ISSUER, audience: AUDIENCE })
    if (payload.type !== 'access') return null
    return payload
  } catch { return null }
}

function dashboardFor(role) {
  if (role === 'manufacturer') return '/seller/dashboard'
  if (role === 'retailer') return '/buyer/explore'
  if (role === 'admin' || role === 'sub_admin') return '/admin/dashboard'
  return '/'
}

// Sub-admin-blocked pages under /admin/*. Sub-admin gets bounced to
// /admin/dashboard if they try to open one of these — matches the API-side
// guard in /lib/auth/authz.js.
const SUB_ADMIN_BLOCK = [
  '/admin/settings',
  '/admin/audit-log',
  '/admin/reports',
  '/admin/marketing',
  '/admin/storefront-analytics',
  '/admin/reset-demo-data',
  '/admin/status',
  '/admin/sub-admins',
  '/admin/payouts',
]

export async function middleware(request) {
  const { pathname, search } = request.nextUrl
  const session = await readSession(request)

  const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/admin/login'
  const isSeller = pathname.startsWith('/seller')
  const isBuyer = pathname.startsWith('/buyer') || pathname.startsWith('/retailer')
  const isAdmin = pathname.startsWith('/admin') && pathname !== '/admin/login'
  const needsAuth = isSeller || isBuyer || isAdmin

  // Redirect logged-in users away from /login
  if (isAuthPage && session) {
    const url = request.nextUrl.clone()
    url.pathname = dashboardFor(session.role)
    url.search = ''
    return NextResponse.redirect(url)
  }

  if (needsAuth && !session) {
    const url = request.nextUrl.clone()
    url.pathname = isAdmin ? '/admin/login' : '/login'
    url.searchParams.set('next', pathname + (search || ''))
    return NextResponse.redirect(url)
  }

  // Role gating
  if (session) {
    if (isSeller && session.role !== 'manufacturer' && session.role !== 'admin') {
      const url = request.nextUrl.clone(); url.pathname = dashboardFor(session.role); return NextResponse.redirect(url)
    }
    if (isBuyer && session.role !== 'retailer' && session.role !== 'admin') {
      const url = request.nextUrl.clone(); url.pathname = dashboardFor(session.role); return NextResponse.redirect(url)
    }
    if (isAdmin && session.role !== 'admin' && session.role !== 'sub_admin') {
      const url = request.nextUrl.clone(); url.pathname = dashboardFor(session.role); return NextResponse.redirect(url)
    }
    // Sub-admins can't open super-admin-only pages — bounce to their
    // dashboard with a query flag so the UI can show a toast.
    if (isAdmin && session.role === 'sub_admin' &&
        SUB_ADMIN_BLOCK.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/dashboard'
      url.searchParams.set('denied', '1')
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/login', '/register', '/seller/:path*', '/buyer/:path*', '/retailer/:path*', '/admin/:path*'],
}
