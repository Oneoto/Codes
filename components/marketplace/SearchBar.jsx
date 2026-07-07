'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, TrendingUp, Clock } from 'lucide-react'
import { PRODUCTS, POPULAR_SEARCHES } from '@/lib/data/products'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

const RECENT_KEY = 'procur.recent-searches'

export default function SearchBar({ value, onChange, placeholder }) {
  const [open, setOpen] = useState(false)
  const [recent, setRecent] = useState([])
  const ref = useRef(null)

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')) } catch {}
    function outside(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [])

  const suggestions = useMemo(() => {
    if (!value) return []
    const q = value.toLowerCase()
    const set = new Set()
    PRODUCTS.forEach((p) => {
      if (p.name.toLowerCase().includes(q)) set.add(p.name)
      if (p.category.toLowerCase().includes(q)) set.add(p.category)
      if (p.manufacturer.name.toLowerCase().includes(q)) set.add(p.manufacturer.name)
    })
    return Array.from(set).slice(0, 6)
  }, [value])

  function commit(term) {
    onChange(term)
    setOpen(false)
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 5)
    setRecent(next)
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch {}
  }

  return (
    <div ref={ref} className="relative">
      <div className={cn('flex items-center gap-2 rounded-2xl border bg-white h-12 px-4 shadow-sm transition-all', open ? 'border-blue-600 ring-4 ring-blue-100' : 'border-slate-200')}>
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Enter' && value && commit(value)}
          placeholder={placeholder || 'Search by product, SKU, category, material, manufacturer…'}
          className="flex-1 bg-transparent outline-none text-sm text-slate-900"
        />
        <kbd className="hidden md:inline-block text-[10px] font-mono font-semibold text-slate-400 bg-slate-100 border border-slate-200 rounded px-1.5">⌘K</kbd>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="absolute z-40 top-full mt-2 w-full rounded-2xl border border-slate-200 bg-white shadow-xl p-3">
            {suggestions.length > 0 ? (
              <>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Suggestions</div>
                {suggestions.map((s) => (
                  <button key={s} onClick={() => commit(s)} className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-sm text-slate-700 flex items-center gap-2">
                    <Search className="h-3 w-3 text-slate-400" /> {s}
                  </button>
                ))}
              </>
            ) : (
              <>
                {recent.length > 0 && <>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Recent</div>
                  {recent.map((r) => (
                    <button key={r} onClick={() => commit(r)} className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-sm text-slate-700">{r}</button>
                  ))}
                </>}
                <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Popular</div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {POPULAR_SEARCHES.map((p) => (
                    <button key={p} onClick={() => commit(p)} className="text-xs px-2 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700">{p}</button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
