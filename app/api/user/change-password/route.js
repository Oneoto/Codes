/**
 * POST /api/user/change-password
 * ------------------------------
 * Signed-in user changes their own password.
 * Body: { currentPassword, newPassword }.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getDb } from '@/lib/db/mongo'
import { hashPassword, verifyPassword } from '@/lib/auth/password'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Sign in required.' }, 401)
  let body = {}
  try { body = await request.json() } catch {}
  const { currentPassword, newPassword } = body || {}
  if (!currentPassword || !newPassword) return json({ ok: false, error: 'Both current and new password are required.' }, 400)
  if (String(newPassword).length < 8) return json({ ok: false, error: 'New password must be at least 8 characters.' }, 400)

  const db = await getDb()
  const user = await db.collection('users').findOne({ id: s.userId })
  if (!user) return json({ ok: false, error: 'User not found.' }, 404)

  // If the account was created without a password (legacy onboarding) we let
  // them set one for the first time without a current-password check.
  if (user.password_hash) {
    const ok = await verifyPassword(currentPassword, user.password_hash)
    if (!ok) return json({ ok: false, error: 'Current password is incorrect.' }, 400)
  }

  const password_hash = await hashPassword(newPassword)
  await db.collection('users').updateOne(
    { id: s.userId },
    { $set: { password_hash, passwordChangedAt: new Date() } },
  )
  return json({ ok: true })
}
