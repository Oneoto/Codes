import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import WarehouseLanding from '@/components/warehouse/WarehouseLanding'

export const metadata = {
  title: 'Procur Warehouse — Storage + Last-mile Delivery for B2B footwear',
  description:
    'Warehouse your footwear inventory with Procur and unlock hyperlocal 30-minute delivery via Procur Express. Zero-lock-in warehousing across 12+ Indian cities.',
  openGraph: {
    title: 'Procur Warehouse — Storage + Last-mile Delivery',
    description:
      'Full-service warehousing + last-mile fulfillment for footwear manufacturers. Pay per SKU per day. Zero lock-in.',
    type: 'website',
  },
}

export default function WarehousePage() {
  return (
    <>
      <Header invert />
      <main id="warehouse">
        <WarehouseLanding />
      </main>
      <Footer />
    </>
  )
}
