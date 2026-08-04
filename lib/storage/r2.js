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

/**
 * SEC-003 hardening: only these content-types are allowed to be uploaded
 * AND to be served inline via the /api/uploads/{key} proxy.  SVG is
 * intentionally excluded because it can carry active <script> content
 * that executes same-origin.
 */
export const SAFE_IMAGE_MIME = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif',
])
const SAFE_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic', 'heif'])

/**
 * A tiny document allowlist for creator media kits / portfolios.
 * PDF only for MVP — browsers render inline safely (still with nosniff +
 * strict CSP on the proxy).
 */
export const SAFE_DOC_MIME = new Set(['application/pdf'])
const SAFE_DOC_EXTS = new Set(['pdf'])

/**
 * Logistics uploads (shipping labels, manifests, waybills) — admin only.
 * Accepts a PDF *or* a photo of the label taken on the ops team's phone.
 */
export const SAFE_LOGISTICS_MIME = new Set([
  'application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp',
])
const SAFE_LOGISTICS_EXTS = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp'])

/** Magic-byte sniff — refuses HTML/SVG/scripts even if the client lied about Content-Type. */
export function sniffImageMime(buffer) {
  if (!buffer || buffer.length < 12) return null
  const b = buffer
  // JPEG FF D8 FF
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg'
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'image/png'
  // GIF "GIF87a" / "GIF89a"
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif'
  // WEBP: "RIFF"...."WEBP"
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
      && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'
  // AVIF/HEIC boxed formats: ftyp box at offset 4
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]).toLowerCase()
    if (brand.startsWith('avif') || brand.startsWith('avis')) return 'image/avif'
    if (brand.startsWith('heic') || brand.startsWith('heix') || brand.startsWith('mif1') || brand.startsWith('msf1')) return 'image/heic'
  }
  return null
}

/** Magic-byte sniff for PDF ("%PDF-"). */
export function sniffDocumentMime(buffer) {
  if (!buffer || buffer.length < 5) return null
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46 && buffer[4] === 0x2D) {
    return 'application/pdf'
  }
  return null
}

function keyFor(originalName, prefix = 'products', kind = 'image') {
  const ext = String(originalName || '').split('.').pop()?.toLowerCase() || 'bin'
  const allowedExts =
    kind === 'document'  ? SAFE_DOC_EXTS  :
    kind === 'logistics' ? SAFE_LOGISTICS_EXTS :
                           SAFE_IMAGE_EXTS
  const safeExt = allowedExts.has(ext) ? ext : 'bin'
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `${prefix}/${date}/${randomUUID()}.${safeExt}`
}

export function urlFor(key) {
  const pub = PUBLIC()
  if (pub) return `${pub}/${key}`
  // Proxy URL — served by /api/uploads/[...key] route (streams from R2)
  return `/api/uploads/${key}`
}

/**
 * Upload a buffer to R2.  SEC-003 hardening:
 *   - Content-Type is derived from magic bytes, NOT from client-supplied
 *     form data. If it cannot be sniffed as a safe image (or document, when
 *     kind='document'), we throw with code 'UNSAFE_CONTENT'.
 *   - The stored Content-Type is normalised, so the download proxy can
 *     safely stream it inline.
 *
 * @param {{ buffer:Buffer, filename:string, prefix?:string, kind?:'image'|'document' }} args
 */
export async function uploadBuffer({ buffer, contentType, filename, prefix, kind = 'image' }) {
  let sniffed = null
  if (kind === 'document') {
    sniffed = sniffDocumentMime(buffer)
    if (!sniffed || !SAFE_DOC_MIME.has(sniffed)) {
      const e = new Error('Only PDF documents are allowed.')
      e.code = 'UNSAFE_CONTENT'
      throw e
    }
  } else if (kind === 'logistics') {
    // Logistics files may be either a PDF label or a photo of the label.
    sniffed = sniffDocumentMime(buffer) || sniffImageMime(buffer)
    if (!sniffed || !SAFE_LOGISTICS_MIME.has(sniffed)) {
      const e = new Error('Only PDF, JPG, PNG or WEBP files are allowed for logistics documents.')
      e.code = 'UNSAFE_CONTENT'
      throw e
    }
  } else {
    sniffed = sniffImageMime(buffer)
    if (!sniffed || !SAFE_IMAGE_MIME.has(sniffed)) {
      const e = new Error('Only JPG, PNG, WEBP, GIF, AVIF or HEIC images are allowed.')
      e.code = 'UNSAFE_CONTENT'
      throw e
    }
  }
  const key = keyFor(filename, prefix, kind)
  await client().send(new PutObjectCommand({
    Bucket: BUCKET(),
    Key: key,
    Body: buffer,
    ContentType: sniffed,
    CacheControl: 'public, max-age=31536000, immutable',
  }))
  return { key, url: urlFor(key), contentType: sniffed }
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
