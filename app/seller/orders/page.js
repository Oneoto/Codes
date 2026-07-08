'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ClipboardList, Inbox, ChevronRight, ArrowRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function SellerOrdersPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Order Details</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <ClipboardList className="h-6 w-6 text-amber-600" /> Order Details
        </h1>
        <p className="mt-1 text-sm text-slate-500">Incoming purchase orders from retailers on Procur.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/50">
          <CardContent className="p-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
              <Inbox className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">No orders yet</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Retailer-facing order routing will be wired up in Sprint 3.4. Once retailers place COD orders on your SKUs, they will appear here with full delivery details and dispatch actions.
            </p>
            <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
              <Link href="/seller/products/new-single"><Sparkles className="h-4 w-4 mr-2" /> Add your first product <ArrowRight className="h-4 w-4 ml-2" /></Link>
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
