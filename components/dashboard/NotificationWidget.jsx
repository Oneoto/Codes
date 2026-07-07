'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, CheckCheck } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export default function NotificationWidget({ initial = [] }) {
  const [items, setItems] = useState(initial)
  const unread = items.filter((i) => !i.read).length
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-slate-500" />
            <h3 className="font-semibold text-slate-900">Notifications</h3>
            {unread > 0 && <Badge className="bg-red-500 hover:bg-red-500 text-white rounded-full text-[10px] h-5 min-w-[20px] px-1.5">{unread}</Badge>}
          </div>
          <button onClick={() => setItems(items.map((i) => ({ ...i, read: true })))}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
            <CheckCheck className="h-3 w-3" /> Mark all read
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
          {items.map((n, i) => (
            <motion.div key={n.id} initial={{ opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}
              className={cn('rounded-xl p-3 border transition-colors', n.read ? 'border-slate-100 bg-white' : 'border-blue-100 bg-blue-50/50')}>
              <div className="flex items-start gap-2">
                {!n.read && <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-500 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 truncate">{n.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.body}</div>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">{n.time}</span>
              </div>
            </motion.div>
          ))}
          {!items.length && (
            <div className="py-8 text-center text-sm text-slate-500">You&apos;re all caught up.</div>
          )}
        </div>
        <a href="/retailer/notifications" className="mt-3 inline-flex text-xs font-semibold text-blue-600 hover:text-blue-700">View all notifications →</a>
      </CardContent>
    </Card>
  )
}
