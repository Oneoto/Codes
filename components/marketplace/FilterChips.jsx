'use client'

import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function FilterChips({ filters, setFilters, onClear }) {
  const chips = []
  for (const [key, val] of Object.entries(filters)) {
    if (Array.isArray(val)) val.forEach((v) => chips.push({ key, val: v, label: v }))
    else if (val === true) chips.push({ key, val: true, label: key === 'readyStock' ? 'Ready Stock' : key === 'verified' ? 'Verified only' : key })
    else if (val && (key === 'priceMin' || key === 'priceMax')) chips.push({ key, val, label: `${key === 'priceMin' ? 'Min' : 'Max'} ₹${val}` })
    else if (val && key === 'moqMax') chips.push({ key, val, label: `MOQ ≤ ${val}` })
    else if (val && key === 'minRating') chips.push({ key, val, label: `${val}+ stars` })
  }
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      <AnimatePresence>
        {chips.map((c, i) => (
          <motion.button key={`${c.key}-${c.val}`} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => setFilters((f) => {
              const v = f[c.key]
              if (Array.isArray(v)) return { ...f, [c.key]: v.filter((x) => x !== c.val) }
              return { ...f, [c.key]: undefined }
            })}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium px-2.5 py-1 hover:bg-blue-100">
            {c.label} <X className="h-3 w-3" />
          </motion.button>
        ))}
      </AnimatePresence>
      <button onClick={onClear} className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1">Clear all</button>
    </div>
  )
}
