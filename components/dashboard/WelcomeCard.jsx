'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Compass, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function WelcomeCard() {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl p-6 md:p-8 shadow-lg">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700" />
      <div className="absolute inset-0 [background:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.15),transparent_45%),radial-gradient(circle_at_85%_85%,rgba(34,197,94,0.2),transparent_55%)]" />
      <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} className="absolute -top-6 right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="text-white max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur">Welcome</span>
          <h2 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight">Welcome to Procur</h2>
          <p className="mt-2 text-blue-100 leading-relaxed">Manage sourcing, discover verified manufacturers, and grow your footwear business — all in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button asChild size="lg" className="rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-semibold h-11 px-5">
            <Link href="/retailer/explore"><Compass className="h-4 w-4 mr-2" /> Explore Products <ArrowRight className="h-4 w-4 ml-2" /></Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/30 h-11 px-5">
            <Link href="/retailer/rfqs"><FileText className="h-4 w-4 mr-2" /> Create RFQ</Link>
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
