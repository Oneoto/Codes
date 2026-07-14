'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function FAQAccordion({ items }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="space-y-3">
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={it.q} className={cn(
            'rounded-2xl border bg-white overflow-hidden transition-colors',
            isOpen ? 'border-blue-200 shadow-sm' : 'border-slate-200',
          )}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? -1 : i)}
              aria-expanded={isOpen}
              className={cn(
                'w-full flex items-center justify-between gap-3 text-left px-5 md:px-6 py-4 outline-none',
                'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset',
              )}
            >
              <span className={cn('font-semibold text-slate-900', isOpen && 'text-blue-800')}>{it.q}</span>
              <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDown className="h-5 w-5 text-slate-500" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-5 md:px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                    {it.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
