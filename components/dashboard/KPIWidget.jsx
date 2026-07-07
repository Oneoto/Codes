'use client'

import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function KPIWidget({ label, value, delta, icon: Icon, tone = 'blue', index = 0 }) {
  const tones = {
    blue:   { bg: 'bg-blue-50',   text: 'text-blue-600',   bar: 'from-blue-500 to-indigo-500' },
    green:  { bg: 'bg-emerald-50',text: 'text-emerald-600',bar: 'from-emerald-500 to-teal-500' },
    amber:  { bg: 'bg-amber-50',  text: 'text-amber-600',  bar: 'from-amber-500 to-orange-500' },
    violet: { bg: 'bg-violet-50', text: 'text-violet-600', bar: 'from-violet-500 to-purple-500' },
  }
  const t = tones[tone] || tones.blue
  const positive = delta && !String(delta).startsWith('-')
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: index * 0.05 }}>
      <Card className="relative overflow-hidden rounded-2xl border-slate-200 hover:shadow-lg transition-shadow">
        <div className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', t.bar)} />
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className={cn('h-10 w-10 rounded-xl grid place-items-center', t.bg)}>
              {Icon ? <Icon className={cn('h-5 w-5', t.text)} /> : null}
            </div>
            {delta && (
              <div className={cn('flex items-center gap-1 text-xs font-semibold', positive ? 'text-emerald-600' : 'text-red-600')}>
                {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {delta}
              </div>
            )}
          </div>
          <div className="mt-4 text-2xl font-bold text-slate-900 tracking-tight">{value}</div>
          <div className="text-xs text-slate-500 mt-1">{label}</div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export function KPIWidgetSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="h-10 w-10 rounded-xl bg-slate-100 animate-pulse" />
      <div className="mt-4 h-7 w-24 bg-slate-100 rounded animate-pulse" />
      <div className="mt-2 h-3 w-32 bg-slate-100 rounded animate-pulse" />
    </div>
  )
}
