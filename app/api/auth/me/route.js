import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'

export async function GET() {
  const s = await getSessionFromCookies()
  if (!s) return NextResponse.json({ ok: false, authenticated: false }, { status: 401 })
  return NextResponse.json({
    ok: true,
    authenticated: true,
    user: { id: s.userId, email: s.email, role: s.role, name: s.name },
  })
}
