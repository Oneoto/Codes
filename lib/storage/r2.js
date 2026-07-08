/**
 * Cloudflare R2 (S3-compatible) uploader.
 *
 * Uses AWS SDK v3 pointed at Cloudflare's R2 endpoint. Uploads accept a Buffer
 * and return a stable object key + a resolvable URL. If R2_PUBLIC_URL is set
 * (bucket has public access enabled or custom domain), URLs point there.
 * Otherwise we return a proxy URL that streams the object through our own
 * /api/uploads/[key] endpoint (slower but works without public bucket).
 */
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { randomUUID } from 'crypto'

let _client
function client() {
  if (!_client) {
    _client = new S3Client({
      region: 'auto',
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    })
  }
  return _client
}

const BUCKET = () => process.env.R2_BUCKET_NAME || 'procur-products'
const PUBLIC = () => (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '')

function keyFor(originalName, prefix = 'products') {
  const ext = String(originalName || '').split('.').pop()?.toLowerCase() || 'bin'
  const safeExt = /^[a-z0-9]{1,5}$/.test(ext) ? ext : 'bin'
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `${prefix}/${date}/${randomUUID()}.${safeExt}`
}

export function urlFor(key) {
  const pub = PUBLIC()
  if (pub) return `${pub}/${key}`
  // Proxy URL — served by /api/uploads/[...key] route (streams from R2)
  return `/api/uploads/${key}`
}

export async function uploadBuffer({ buffer, contentType, filename, prefix }) {
  const key = keyFor(filename, prefix)
  await client().send(new PutObjectCommand({
    Bucket: BUCKET(),
    Key: key,
    Body: buffer,
    ContentType: contentType || 'application/octet-stream',
    CacheControl: 'public, max-age=31536000, immutable',
  }))
  return { key, url: urlFor(key) }
}

/**
 * Stream an object back to the client (used by the /api/uploads/[...key] proxy).
 * Returns { body: ReadableStream, contentType }.
 */
export async function getObjectStream(key) {
  const res = await client().send(new GetObjectCommand({ Bucket: BUCKET(), Key: key }))
  return {
    body: res.Body,
    contentType: res.ContentType || 'application/octet-stream',
    contentLength: res.ContentLength,
    lastModified: res.LastModified,
  }
}
