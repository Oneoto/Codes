/**
 * GET  /api/seller/storefront
 * POST /api/seller/storefront   (body: { slug })
 * -----------------------------------------------
 * Auth: manufacturer only.
 *
 * GET returns the current slug (lazily creating one from businessName if the
 * user doesn't have one yet).
 *
 * POST lets the manufacturer choose a custom slug. Validates format + collision.
 */
import { NextResponse } from 'next/server'
import { MongoClient } from 'mongodb'
import { getSessionFromCookies } from '@/lib/auth/session'
import { ensureSellerSlug, slugify } from '@/lib/store/slug-service'

let _client
async function db() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  return _client.db(process.env.DB_NAME || 'procur')
}

function json(payload, status = 200) {
  return NextResponse.json(payload, { status })
}

export async function GET() {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') return json({ ok: false, error: 'Manufacturer only.' }, 403)

  const slug = await ensureSellerSlug(s.userId)
  const database = await db()
  const u = await database.collection('users').findOne(
    { id: s.userId },
    { projection: { _id: 0, slug: 1, tagline: 1, about: 1, logoUrl: 1, coverUrl: 1, businessName: 1 } },
  )
  return json({
    ok: true,
    slug,
    storefrontPath: slug ? `/store/${slug}` : null,
    branding: {
      businessName: u?.businessName || '',
      tagline:  u?.tagline  || '',
      about:    u?.about    || '',
      logoUrl:  u?.logoUrl  || null,
      coverUrl: u?.coverUrl || null,
    },
  })
}

export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') return json({ ok: false, error: 'Manufacturer only.' }, 403)

  let body = {}
  try { body = await request.json() } catch { body = {} }

  const database = await db()
  const $set = {}
  const now = new Date().toISOString()

  /* ---------------- Slug (optional) ---------------- */
  if (body.slug !== undefined) {
    const requested = slugify(body.slug || '')
    if (!requested || requested.length < 3) {
      return json({ ok: false, error: 'Slug must be at least 3 characters (a–z, 0–9, dashes).' }, 400)
    }
    if (requested.length > 60) {
      return json({ ok: false, error: 'Slug too long. Max 60 characters.' }, 400)
    }
    const RESERVED = new Set(['admin','api','seller','retailer','buyer','store','login','signup','get-started','about','community','warehouse','delivery-time','support','settings','help','terms','privacy'])
    if (RESERVED.has(requested)) {
      return json({ ok: false, error: 'That slug is reserved. Try another.' }, 400)
    }
    const clash = await database.collection('users').findOne(
      { slug: requested, id: { $ne: s.userId } },
      { projection: { _id: 0, id: 1 } },
    )
    if (clash) return json({ ok: false, error: 'Slug already taken. Pick a different one.' }, 409)
    $set.slug = requested
  }

  /* ---------------- Branding (all optional) ---------------- */
  if (body.tagline !== undefined) {
    const t = String(body.tagline || '').trim().slice(0, 140)
    $set.tagline = t
  }
  if (body.about !== undefined) {
    const a = String(body.about || '').trim().slice(0, 2000)
    $set.about = a
  }
  if (body.logoUrl !== undefined) {
    const v = body.logoUrl === null ? null : String(body.logoUrl).trim().slice(0, 500)
    $set.logoUrl = v || null
  }
  if (body.coverUrl !== undefined) {
    const v = body.coverUrl === null ? null : String(body.coverUrl).trim().slice(0, 500)
    $set.coverUrl = v || null
  }

  if (Object.keys($set).length === 0) {
    return json({ ok: false, error: 'Nothing to update. Send slug, tagline, about, logoUrl or coverUrl.' }, 400)
  }
  $set.updatedAt = now

  await database.collection('users').updateOne({ id: s.userId }, { $set })

  // Return the freshly saved state so the client can trust the response as source of truth.
  const u = await database.collection('users').findOne(
    { id: s.userId },
    { projection: { _id: 0, slug: 1, tagline: 1, about: 1, logoUrl: 1, coverUrl: 1, businessName: 1 } },
  )
  return json({
    ok: true,
    slug: u?.slug,
    storefrontPath: u?.slug ? `/store/${u.slug}` : null,
    branding: {
      businessName: u?.businessName || '',
      tagline:  u?.tagline  || '',
      about:    u?.about    || '',
      logoUrl:  u?.logoUrl  || null,
      coverUrl: u?.coverUrl || null,
    },
  })
}
