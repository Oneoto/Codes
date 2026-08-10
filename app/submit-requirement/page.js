import SubmitRequirementClient from './SubmitRequirementClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Submit a Product Requirement — Procur',
  description: 'Tell us what you need. Retailers can request any footwear SKU by name, target price and photo — our team will source it for you in 24 hours.',
  openGraph: {
    title: 'Submit a Product Requirement — Procur',
    description: 'Tell us what you need. We\u2019ll source it for you within 24 hours.',
    type: 'website',
  },
}

export default function SubmitRequirementPage() {
  return <SubmitRequirementClient />
}
