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
      const gst = (body.gst || '').toUpperCase().trim()
      const valid = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}[Z]{1}[A-Z0-9]{1}$/.test(gst) || gst.length === 15
      if (!valid) return json({ ok: false, error: 'Invalid GST number format' }, 400)
      // MOCKED: In production this would call the GSTN API.
      const stateCode = gst.slice(0, 2)
      const stateMap = { '07': 'Delhi', '09': 'Uttar Pradesh', '27': 'Maharashtra', '29': 'Karnataka', '33': 'Tamil Nadu', '08': 'Rajasthan', '19': 'West Bengal', '24': 'Gujarat' }
      return json({
        ok: true,
        gst,
        businessName: 'Verified Enterprises Pvt. Ltd.',
        address: 'Plot 42, Industrial Area, Phase-2',
        state: stateMap[stateCode] || 'Uttar Pradesh',
        city: 'Agra',
        pincode: '282001',
        verifiedAt: new Date().toISOString(),
      })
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
