'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function QuickAction({ title, description, icon: Icon, href, tone = 'blue', index = 0 }) {
  const tones = {
    blue: 'from-blue-500 to-indigo-500',
    green: 'from-emerald-500 to-teal-500',
    amber: 'from-amber-500 to-orange-500',
    violet: 'from-violet-500 to-purple-500',
  }
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: index * 0.05 }} whileHover={{ y: -4 }}>
      <Link href={href} className="group block rounded-2xl border border-slate-200 bg-white p-5 hover:shadow-lg hover:border-blue-200 transition-all">
        <div className="flex items-start justify-between">
          <div className={cn('h-11 w-11 rounded-xl grid place-items-center bg-gradient-to-br shadow-md', tones[tone])}>
            <Icon className="h-5 w-5 text-white" strokeWidth={2} />
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
        </div>
        <div className="mt-4 font-semibold text-slate-900 text-sm">{title}</div>
        <div className="mt-0.5 text-xs text-slate-500 leading-relaxed">{description}</div>
      </Link>
    </motion.div>
  )
}
