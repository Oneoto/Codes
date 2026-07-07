'use client'

import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const STATUS_STYLES = {
  created:  { bg: 'bg-blue-100',    text: 'text-blue-700',    label: 'New' },
  success:  { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Confirmed' },
  updated:  { bg: 'bg-amber-100',   text: 'text-amber-700',   label: 'Updated' },
  reply:    { bg: 'bg-violet-100',  text: 'text-violet-700',  label: 'Reply' },
}

function relativeTime(iso) {
  const d = new Date(iso).getTime()
  const s = Math.round((Date.now() - d) / 1000)
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  return `${Math.round(s / 86400)}d ago`
}

export default function ActivityTimeline({ items = [], title = 'Recent Activity' }) {
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <a href="#" className="text-xs font-semibold text-blue-600 hover:text-blue-700">View all</a>
        </div>
        <ol className="relative border-l border-slate-200 pl-4 space-y-4">
          {items.map((a, i) => {
            const s = STATUS_STYLES[a.status] || STATUS_STYLES.updated
            const Icon = a.icon
            return (
              <motion.li key={a.id || i} initial={{ opacity: 0, x: -6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                <span className={cn('absolute -left-[9px] mt-1 h-4 w-4 rounded-full grid place-items-center', s.bg)}>
                  {Icon ? <Icon className={cn('h-2.5 w-2.5', s.text)} strokeWidth={3} /> : <span className={cn('h-1.5 w-1.5 rounded-full', s.text.replace('text-','bg-'))} />}
                </span>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-slate-900"><span className="font-semibold">{a.title}</span></div>
                    {a.description && <div className="text-xs text-slate-500 mt-0.5 truncate">{a.description}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className={cn('text-[10px]', s.bg, s.text, 'border-transparent')}>{s.label}</Badge>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">{relativeTime(a.ts)}</span>
                  </div>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
