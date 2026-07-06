import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  return NextResponse.json({ ok: true, service: 'shoebazaar-b2b', status: 'live' })
}

export async function POST(request, { params }) {
  try {
    const body = await request.json().catch(() => ({}))
    return NextResponse.json({ ok: true, received: body })
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
