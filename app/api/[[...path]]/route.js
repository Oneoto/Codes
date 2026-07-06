import { NextResponse } from 'next/server'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

let client
async function getDb() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
  }
  const dbName = process.env.DB_NAME || 'procur'
  return client.db(dbName)
}

function json(data, status = 200) {
  return NextResponse.json(data, { status })
}

export async function GET(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    if (path === '' || path === undefined) {
      return json({ ok: true, service: 'procur-b2b', status: 'live' })
    }
    if (path.startsWith('onboarding/')) {
      const id = path.split('/')[1]
      const db = await getDb()
      const doc = await db.collection('onboarding').findOne({ id })
      return json({ ok: true, doc })
    }
    return json({ ok: true, path })
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}

export async function POST(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    const body = await request.json().catch(() => ({}))

    if (path === 'onboarding') {
      const db = await getDb()
      const id = body.id || randomUUID()
      const now = new Date().toISOString()
      const doc = { ...body, id, updatedAt: now, createdAt: body.createdAt || now }
      await db.collection('onboarding').updateOne({ id }, { $set: doc }, { upsert: true })
      return json({ ok: true, id, saved: true })
    }

    if (path === 'onboarding/verify-gst') {
      const { verifyGstin } = await import('@/lib/kyc/gst-service.js')
      const result = await verifyGstin(body.gst, { source: 'onboarding_step2', requestedBy: body.userId || request.headers.get('x-request-id') || 'anonymous' })
      const status = result.status || (result.ok ? 200 : 400)
      if (result.ok) {
        return json({
          ok: true,
          cached: !!result.cached,
          provider: result.provider,
          verifiedAt: result.verifiedAt,
          gstin: result.data.gstin,
          legalName: result.data.legalName,
          tradeName: result.data.tradeName,
          registrationStatus: result.data.registrationStatus,
          taxpayerType: result.data.taxpayerType,
          constitutionOfBusiness: result.data.constitutionOfBusiness,
          dateOfRegistration: result.data.dateOfRegistration,
          address: result.data.address,
          state: result.data.state,
          city: result.data.city,
          pincode: result.data.pincode,
          natureOfBusiness: result.data.natureOfBusiness,
          // Back-compat aliases so older UI code keeps working:
          businessName: result.data.legalName || result.data.tradeName,
        }, status)
      }
      return json({ ok: false, code: result.code, error: result.message, retryable: result.retryable, retryAfterMs: result.retryAfterMs }, status)
    }

    if (path === 'onboarding/send-otp') {
      // MOCKED: In production this would call an SMS gateway.
      return json({ ok: true, sent: true, message: 'OTP sent to your mobile number' })
    }

    if (path === 'onboarding/verify-otp') {
      const { otp } = body
      // MOCKED: Accept any 6-digit code.
      if (!otp || String(otp).length !== 6) return json({ ok: false, error: 'Enter a 6-digit OTP' }, 400)
      return json({ ok: true, verified: true })
    }

    return json({ ok: true, received: body })
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}
