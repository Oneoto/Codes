import { redirect } from 'next/navigation'
import QRCode from 'qrcode'
import { getSessionFromCookies } from '@/lib/auth/session'
import { ensureSellerSlug, getSellerBySlug } from '@/lib/store/slug-service'
import PosterClient from './PosterClient'

/**
 * /seller/storefront/poster
 * -------------------------
 * Print-ready QR poster for the manufacturer's public storefront.  Renders the
 * QR code to a data-URL on the server so no client-side dependency is needed
 * and the print preview is instant.  Uses A4 CSS via @media print in the
 * client component.
 *
 * Auth: manufacturer only (redirected to /login otherwise).
 */
export const dynamic = 'force-dynamic'

export default async function PosterPage() {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') redirect('/login?next=/seller/storefront/poster')

  const slug = await ensureSellerSlug(s.userId)
  const seller = slug ? await getSellerBySlug(slug) : null
  if (!seller || !slug) redirect('/seller/dashboard')

  const publicUrl =
    (process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '') || '') + `/store/${slug}`
  // Encode ?src=qr so hits from the printed QR are counted separately from
  // organic /store/{slug} views in the analytics dashboard.
  const qrTargetUrl = `${publicUrl}?src=qr`

  // Server-side QR generation — high error correction so the QR still scans
  // even with a logo overlay or a slight print smudge.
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
    />
  )
}
