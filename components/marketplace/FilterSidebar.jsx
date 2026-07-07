'use client'

import { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Group({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-slate-100 py-3">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 uppercase tracking-wider">
        {title}
        <ChevronDown className={cn('h-3 w-3 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-2 space-y-1.5">{children}</div>}
    </div>
  )
}

function Check({ label, active, onToggle, count }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group text-sm">
      <input type="checkbox" checked={active} onChange={onToggle}
        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 focus:ring-2 focus:ring-offset-0" />
      <span className={cn('flex-1 truncate', active ? 'text-blue-700 font-medium' : 'text-slate-700 group-hover:text-slate-900')}>{label}</span>
      {count != null && <span className="text-[10px] text-slate-400">{count}</span>}
    </label>
  )
}

export default function FilterSidebar({ filters, setFilters, counts, options, onClear }) {
  function toggle(key, val) {
    setFilters((f) => {
      const set = new Set(f[key] || [])
      set.has(val) ? set.delete(val) : set.add(val)
      return { ...f, [key]: Array.from(set) }
    })
  }
  const activeCount = Object.values(filters).flat().length + (filters.priceMin || filters.priceMax ? 1 : 0) + (filters.readyStock ? 1 : 0) + (filters.verified ? 1 : 0)

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="lg:sticky lg:top-[92px] rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-slate-900">Filters</h3>
          {activeCount > 0 && (
            <button onClick={onClear} className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              <X className="h-3 w-3" /> Clear ({activeCount})
            </button>
          )}
        </div>

        <Group title="Category">
          {options.categories.map((c) => (
            <Check key={c} label={c} active={filters.categories?.includes(c)} onToggle={() => toggle('categories', c)} count={counts.categories?.[c]} />
          ))}
        </Group>

        <Group title="Manufacturer">
          {options.manufacturers.map((m) => (
            <Check key={m} label={m} active={filters.manufacturers?.includes(m)} onToggle={() => toggle('manufacturers', m)} />
          ))}
        </Group>

        <Group title="State">
          {options.states.map((s) => (
            <Check key={s} label={s} active={filters.states?.includes(s)} onToggle={() => toggle('states', s)} />
          ))}
        </Group>

        <Group title="Gender">
          {options.genders.map((g) => (
            <Check key={g} label={g} active={filters.genders?.includes(g)} onToggle={() => toggle('genders', g)} />
          ))}
        </Group>

        <Group title="Material">
          {options.materials.map((m) => (
            <Check key={m} label={m} active={filters.materials?.includes(m)} onToggle={() => toggle('materials', m)} />
          ))}
        </Group>

        <Group title="Color">
          <div className="flex flex-wrap gap-2">
            {options.colors.map((c) => {
              const active = filters.colors?.includes(c)
              return (
                <button key={c} onClick={() => toggle('colors', c)} title={c}
                  className={cn('h-6 w-6 rounded-full ring-2 transition-all', active ? 'ring-blue-600 scale-110' : 'ring-slate-200 hover:ring-slate-400')}
                  style={{ background: colorHex(c) }} />
              )
            })}
          </div>
        </Group>

        <Group title="Size">
          <div className="grid grid-cols-3 gap-1.5">
            {options.sizes.map((s) => {
              const active = filters.sizes?.includes(s)
              return (
                <button key={s} onClick={() => toggle('sizes', s)}
                  className={cn('rounded-md px-2 py-1 text-xs border transition-all', active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400')}>
                  {s.replace('UK ','')}
                </button>
              )
            })}
          </div>
        </Group>

        <Group title="MOQ (pairs)">
          {[50,100,250,500,1000].map((n) => (
            <Check key={n} label={`Up to ${n}`} active={filters.moqMax === n} onToggle={() => setFilters((f) => ({ ...f, moqMax: f.moqMax === n ? undefined : n }))} />
          ))}
        </Group>

        <Group title="Price Range">
          <div className="flex items-center gap-2">
            <input type="number" placeholder="Min" value={filters.priceMin || ''} onChange={(e) => setFilters((f) => ({ ...f, priceMin: +e.target.value || undefined }))}
              className="w-full h-8 px-2 rounded-md border border-slate-200 text-xs" />
            <span className="text-slate-400 text-xs">to</span>
            <input type="number" placeholder="Max" value={filters.priceMax || ''} onChange={(e) => setFilters((f) => ({ ...f, priceMax: +e.target.value || undefined }))}
              className="w-full h-8 px-2 rounded-md border border-slate-200 text-xs" />
          </div>
        </Group>

        <Group title="Other">
          <Check label="Ready Stock only" active={!!filters.readyStock} onToggle={() => setFilters((f) => ({ ...f, readyStock: !f.readyStock }))} />
          <Check label="Verified suppliers only" active={!!filters.verified} onToggle={() => setFilters((f) => ({ ...f, verified: !f.verified }))} />
        </Group>

        <Group title="Dispatch Time" defaultOpen={false}>
          {options.dispatch.map((d) => (
            <Check key={d} label={d} active={filters.dispatch?.includes(d)} onToggle={() => toggle('dispatch', d)} />
          ))}
        </Group>

        <Group title="Minimum Rating" defaultOpen={false}>
          {[4.5, 4, 3.5, 3].map((r) => (
            <Check key={r} label={`${r}+ stars`} active={filters.minRating === r} onToggle={() => setFilters((f) => ({ ...f, minRating: f.minRating === r ? undefined : r }))} />
          ))}
        </Group>
      </div>
    </aside>
  )
}

function colorHex(name) {
  const map = { Black:'#111827', White:'#f8fafc', Brown:'#78350f', Blue:'#2563eb', Red:'#dc2626', Grey:'#64748b', Tan:'#c8a26b' }
  return map[name] || '#94a3b8'
}
