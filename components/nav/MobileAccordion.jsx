'use client'
/**
 * A minimal, accessible accordion used inside the mobile drawer.  Kept local
 * (rather than reaching for shadcn's Accordion) so we can control focus, keys,
 * and animation timing precisely.
 */
import { useState, useId, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function MobileAccordion({
  title, defaultOpen = false, badge = null, icon = null, children, controlled, onToggle,
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen)
  const open = controlled ?? uncontrolled
  const setOpen = (v) => { if (controlled === undefined) setUncontrolled(v); onToggle?.(v) }
  const btnId = useId()
  const panelId = useId()

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
      <button
        id={btnId}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          'w-full flex items-center justify-between gap-2 px-4 py-3 text-left outline-none',
          'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset',
          'transition-colors',
          open ? 'bg-blue-50/60 text-blue-800' : 'text-slate-800 hover:bg-slate-50',
        )}
      >
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          {icon}
          {title}
          {badge && (
            <span className="ml-1 inline-flex items-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{badge}</span>
          )}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={btnId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="px-2 py-2 space-y-0.5 bg-white">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
