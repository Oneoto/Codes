import Link from 'next/link'
import { CheckCircle2, ArrowRight, Home, Package } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Payment Successful — Procur' }

export default async function CheckoutSuccessPage({ searchParams }) {
  const sp = (await searchParams) || {}
  const orderNumber = sp.order || sp.orderNumber || ''
  return (
    <div className="min-h-[70vh] grid place-items-center px-4 py-12">
      <Card className="max-w-lg w-full rounded-3xl border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
        <CardContent className="p-8 md:p-12 text-center">
          <div className="h-16 w-16 rounded-full bg-emerald-500 grid place-items-center mx-auto shadow-lg shadow-emerald-500/30">
            <CheckCircle2 className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-4 text-2xl md:text-3xl font-bold text-slate-900">Payment successful 🎉</h1>
          <p className="mt-2 text-sm md:text-base text-slate-600">
            Your order has been placed and payment received. Our sellers will start dispatching within the promised window.
          </p>
          {orderNumber && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white border border-emerald-200 px-4 py-2 font-mono text-sm font-bold text-emerald-800">
              Order: {orderNumber}
            </div>
          )}
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2">
            <Button asChild variant="outline" className="rounded-xl"><Link href="/retailer/dashboard"><Home className="h-4 w-4 mr-1.5" /> Dashboard</Link></Button>
            <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700"><Link href="/retailer/orders"><Package className="h-4 w-4 mr-1.5" /> My Orders <ArrowRight className="h-4 w-4 ml-1.5" /></Link></Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
