'use client'

import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { X, GitCompare, FilePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function CompareBar({ items, onRemove, onClear, onOpen }) {
  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(96vw,900px)] rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-800 p-3 flex items-center gap-3">
          <GitCompare className="h-5 w-5 text-blue-400 shrink-0" />
          <div className="text-xs">
            <div className="font-bold">{items.length} of 4 selected</div>
            <div className="text-slate-400">Compare pricing, MOQ, dispatch and more</div>
          </div>
          <div className="flex-1 flex items-center gap-2 overflow-x-auto">
            {items.map((p) => (
              <div key={p.id} className="relative group shrink-0">
                <div className="h-11 w-11 rounded-lg bg-slate-800 overflow-hidden">
                  <Image src={p.image} alt="" width={44} height={44} className="h-full w-full object-cover" />
                </div>
                <button onClick={() => onRemove(p)} className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-500 grid place-items-center text-white">
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
            {Array.from({ length: 4 - items.length }).map((_, i) => (
              <div key={i} className="h-11 w-11 rounded-lg border-2 border-dashed border-slate-700" />
            ))}
          </div>
          <Button onClick={onOpen} disabled={items.length < 2} className="h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs disabled:opacity-40">
            Compare ({items.length})
          </Button>
          <button onClick={onClear} className="h-9 w-9 grid place-items-center rounded-lg hover:bg-slate-800" aria-label="Clear"><X className="h-4 w-4" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
