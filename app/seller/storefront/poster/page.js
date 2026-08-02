import { redirect } from 'next/navigation'
import QRCode from 'qrcode'
import { getSessionFromCookies } from '@/lib/auth/session'
import { ensureSellerSlug, getSellerBySlug } from '@/lib/store/slug-service'
import PosterClient from './PosterClient'

/**
 * /seller/storefront/poster
 * -------------------------
 * Print-ready QR poster for the manufacturer's public storefront.
 *
 * Query params:
 *   ?tag=<label>  → embeds `pt=<label>` into the QR URL so scans from this
 *                   specific printed poster are attributed to the tag in the
 *                   analytics dashboard. Empty/absent → untagged poster.
 *
 * Auth: manufacturer only (redirected to /login otherwise).
 */
export const dynamic = 'force-dynamic'

/** Same normaliser used by the analytics service — url-safe + lower-cased. */
function normaliseTag(v) {
  if (!v) return ''
  return String(v).slice(0, 40).replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase()
}

export default async function PosterPage({ searchParams }) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') redirect('/login?next=/seller/storefront/poster')

  const slug = await ensureSellerSlug(s.userId)
  const seller = slug ? await getSellerBySlug(slug) : null
  if (!seller || !slug) redirect('/seller/dashboard')

  const sp = await searchParams
  const tag = normaliseTag(sp?.tag)

  const publicUrl =
    (process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '') || '') + `/store/${slug}`
  // Encode ?src=qr so hits from the printed QR are counted separately from
  // organic /store/{slug} views in the analytics dashboard. Poster tag is
  // encoded as ?pt=<tag> when present.
  const qrTargetUrl = tag ? `${publicUrl}?src=qr&pt=${tag}` : `${publicUrl}?src=qr`

  // Server-side QR generation for the FIRST paint. Once the seller picks a
  // theme or changes the tag on the client, the QR is regenerated in-browser.
  const qrDataUrl = await QRCode.toDataURL(qrTargetUrl, {
    errorCorrectionLevel: 'H',
    margin: 1,
    scale: 12,
    color: { dark: '#0f172a', light: '#ffffff' },
  })

  return (
    <PosterClient
      seller={seller}
      publicUrl={publicUrl}
      qrDataUrl={qrDataUrl}
      initialTag={tag}
    />
  )
}
