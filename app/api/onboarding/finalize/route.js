/**
 * POST /api/onboarding/finalize
 * ------------------------------
 * Turns a completed onboarding draft into a real, login-able user account.
 *
 * The client sends everything captured during /get-started plus a chosen
 * `password`.  We:
 *   1. Validate the payload (email + password + role + business essentials).
 *   2. Create a user in the `users` collection via createUser() so it flows
 *      through the normal password_hash + role sanitisation path.
 *   3. Copy KYC + business fields onto the user doc so admins can filter and
 *      the seller storefront has data to render.
 *   4. Link the onboarding doc back to the new userId so we don't orphan it.
 *   5. Issue a session cookie so the user is auto-logged in on redirect.
 *
 * SAFE ROLE LIST: 'manufacturer' | 'retailer'. Anything else is rejected —
 * you can't create an admin via public onboarding.
 */
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/mongo'
import { createUser } from '@/lib/auth/users'
import { issueSession } from '@/lib/auth/session'
import { logAdmin } from '@/lib/audit/audit-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

const ALLOWED_ROLES = new Set(['manufacturer', 'retailer'])

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON.' }, 400) }
  const { id, role, info = {}, profile = {}, password } = body || {}

  if (!ALLOWED_ROLES.has(role)) return json({ ok: false, error: 'Invalid role.' }, 400)
  if (!info.email) return json({ ok: false, error: 'Email is required.' }, 400)
  if (!password || String(password).length < 8) {
    return json({ ok: false, error: 'Password must be at least 8 characters.' }, 400)
  }

  // 1. Create the user account. createUser() enforces uniqueness for
  //    email + mobile + gstin (all three of which map to a single Procur
  //    account per the product rule). If any collides, we surface a
  //    friendly "Duplicate account found" error with a `code` the frontend
  //    can branch on.
  const created = await createUser({
    email:  info.email,
    password,
    name:   info.ownerName || info.businessName || null,
    mobile: info.mobile || null,
    gstin:  info.gst || null,
    role,
    provider: 'onboarding',
  })
  if (!created.ok) {
    const messages = {
      EMAIL_EXISTS:  'Duplicate account found — this email is already linked to a Procur account. Please sign in instead.',
      MOBILE_EXISTS: 'Duplicate account found — this mobile number is already linked to a Procur account. Please sign in using OTP.',
      GSTIN_EXISTS:  'Duplicate account found — a Procur account already exists for this GSTIN. Please sign in with the original owner\'s email or mobile.',
      INVALID_MOBILE: 'Please enter a valid 10-digit Indian mobile number.',
      INVALID_GSTIN:  'The GSTIN looks invalid. It must be 15 alphanumeric characters.',
    }
    const status = ['EMAIL_EXISTS', 'MOBILE_EXISTS', 'GSTIN_EXISTS'].includes(created.code) ? 409 : 400
    return json({
      ok: false, code: created.code || 'CREATE_FAILED',
      error: messages[created.code] || 'Could not create account. Please try again.',
    }, status)
  }

  // 2. Enrich the user doc with KYC + business fields that the app expects.
  //    NOTE: mobile + gstin are deliberately NOT overwritten here — createUser
  //    already saved the normalised versions and we don't want to clobber
  //    them with the raw form input.
  const db = await getDb()
  const enrichment = {
    businessName:  info.businessName || null,
    ownerName:     info.ownerName    || null,
    mobileVerified: !!info.mobileVerified,
    pan:           info.pan          || null,
    address:       info.address      || null,
    city:          info.city         || null,
    state:         info.state        || null,
    website:       info.website      || null,
    kycStatus:     info.gstVerified ? 'verified' : 'pending',
    verified:      !!info.gstVerified,
    // Any richer profile blob captured in Step 4 (retailer) rides along too.
    profile:       profile && Object.keys(profile).length ? profile : null,
    onboardingCompleted: true,
    updatedAt: new Date(),
  }
  await db.collection('users').updateOne({ id: created.user.id }, { $set: enrichment })

  // 3. Link the onboarding doc back to the new user so we don't orphan it.
  if (id) {
    await db.collection('onboarding').updateOne(
      { id },
      { $set: { userId: created.user.id, status: 'completed', completedAt: new Date().toISOString() } },
    )
  }

  // 4. Audit — new self-signup manufacturers/retailers show up in the admin log.
  logAdmin({
    actor: { userId: created.user.id, name: info.businessName, email: info.email, role },
    action: role === 'manufacturer' ? 'onboarding.manufacturer.created' : 'onboarding.retailer.created',
    entity: 'user',
    entityId: created.user.id,
    summary: `New ${role} signed up via /get-started — ${info.businessName || info.email}.`,
    meta: { gstin: info.gst || null, city: info.city, state: info.state },
    req: request,
  })

  // 5. Issue session so the user lands on their dashboard already logged in.
  const res = json({
    ok: true,
    user: { ...created.user, ...enrichment, id: created.user.id },
    redirect: role === 'manufacturer' ? '/seller/dashboard' : '/retailer/explore',
  })
  return issueSession(res, { ...created.user, role }, { remember: true })
}
