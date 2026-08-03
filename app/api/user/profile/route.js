/**
 * Profile update endpoints for the signed-in user.
 * -------------------------------------------------
 * PUT  /api/user/profile          → update name / mobile / avatarUrl
 * POST /api/user/change-password  → verify current password, set new one
 *
 * Both routes require an active session (any role).  Business/KYC fields
 * (gstin, businessName, address, etc.) are intentionally excluded here —
 * those live under Business Settings and go through separate endpoints.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getDb } from '@/lib/db/mongo'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET() {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Sign in required.' }, 401)
  const db = await getDb()
  const user = await db.collection('users').findOne(
    { id: s.userId },
    { projection: { _id: 0, password_hash: 0 } },
  )
  if (!user) return json({ ok: false, error: 'User not found.' }, 404)
  return json({ ok: true, user })
}

export async function PUT(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Sign in required.' }, 401)
  let body = {}
  try { body = await request.json() } catch {}

  // Whitelist — keep this tight so downstream code can never trust a rogue
  // field name (e.g. `role`, `email`, `verified`) sneaking through.
  const set = {}
  if (typeof body.name === 'string')      set.name      = body.name.trim().slice(0, 120)
  if (typeof body.mobile === 'string')    set.mobile    = body.mobile.trim().slice(0, 20)
  if (typeof body.avatarUrl === 'string') set.avatarUrl = body.avatarUrl.trim().slice(0, 600)
  if (typeof body.bio === 'string')       set.bio       = body.bio.slice(0, 500)
  if (Object.keys(set).length === 0) return json({ ok: false, error: 'Nothing to update.' }, 400)

  set.updatedAt = new Date()

  const db = await getDb()
  await db.collection('users').updateOne({ id: s.userId }, { $set: set })
  const user = await db.collection('users').findOne(
    { id: s.userId },
    { projection: { _id: 0, password_hash: 0 } },
  )
  return json({ ok: true, user })
}
