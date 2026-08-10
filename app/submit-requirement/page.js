import SubmitRequirementClient from './SubmitRequirementClient'
import { getSessionFromCookies } from '@/lib/auth/session'
import { findUserById } from '@/lib/auth/users'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Submit a Product Requirement — Procur',
  description: 'Tell us what you need. Retailers can request any footwear SKU by name, target price and photo — our team will source it for you in 24 hours.',
  openGraph: {
    title: 'Submit a Product Requirement — Procur',
    description: 'Tell us what you need. We’ll source it for you within 24 hours.',
    type: 'website',
  },
}

/**
 * Public submit-requirement page. Anonymous users get a blank form.
 * Signed-in retailers get their profile fields pre-filled (retailer name,
 * uploaded-by, phone, email, GSTIN) so they can send a request in a couple
 * of taps. They can still edit any field before submitting.
 */
export default async function SubmitRequirementPage() {
  const session = await getSessionFromCookies()
  let prefill = null
  let identity = null
  if (session?.userId) {
    try {
      const user = await findUserById(session.userId)
      if (user) {
        prefill = {
          retailerName:   user.businessName || user.name || '',
          uploadedByName: user.name || user.contactName || '',
          phone:          user.mobile || user.phone || '',
          email:          user.email || '',
          gstin:          user.gstin || user.gst || '',
        }
        identity = {
          name:     user.name || user.businessName || 'You',
          email:    user.email || null,
          role:     session.role || user.role || null,
          verified: !!user.verified,
        }
      }
    } catch { /* fail open — form still renders empty */ }
  }
  return <SubmitRequirementClient prefill={prefill} identity={identity} />
}
