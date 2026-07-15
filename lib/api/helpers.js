/**
 * Tiny shared helpers for /app/app/api route handlers.
 */
import { NextResponse } from 'next/server'

export function json(data, status = 200, headers = undefined) {
  return NextResponse.json(data, headers ? { status, headers } : { status })
}

/**
 * Standard JSON body parser. Returns {} on any parse failure so handlers
 * don't have to sprinkle try/catch everywhere.
 */
export async function readJson(request) {
  try { return await request.json() } catch { return {} }
}

/**
 * Consistent client IP extraction (behind proxy/ingress).
 */
export function clientIp(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || request.headers.get('x-real-ip')
    || null
}
