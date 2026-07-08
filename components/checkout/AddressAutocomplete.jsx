'use client'

/**
 * Debounced address autocomplete input backed by our /api/places/autocomplete
 * proxy (which in turn calls OlaMaps). Selecting a prediction pulls place
 * details and pre-fills the parent form (address, city, state, pincode).
 *
 * Props:
 *   value              current text value
 *   onChange(text)     called on every keystroke
 *   onSelect(place)    called when user picks a prediction; place has
 *                      { formattedAddress, city, state, pincode, placeId, location }
 *   placeholder, className, id
 */
import { useEffect, useRef, useState } from 'react'
import { MapPin, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function AddressAutocomplete({
  value = '',
  onChange,
  onSelect,
  placeholder = 'Start typing your address…',
  className,
  id,
  required,
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [highlight, setHighlight] = useState(-1)
  const wrapperRef = useRef(null)

  // Debounced fetch
  useEffect(() => {
    if (!value || value.trim().length < 2) {
      setItems([]); setLoading(false); return
    }
    setLoading(true)
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(value)}`, {
          signal: ctrl.signal, credentials: 'include',
        })
        const data = await res.json()
        setItems(Array.isArray(data.predictions) ? data.predictions : [])
        setHighlight(-1)
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }, 250)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [value])

  // Close on outside click
  useEffect(() => {
    function onClick(e) { if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  async function choose(pred) {
    setOpen(false)
    onChange?.(pred.description || pred.mainText || '')
    try {
      const res = await fetch(`/api/places/details/${encodeURIComponent(pred.placeId)}`, { credentials: 'include' })
      const data = await res.json()
      if (data?.ok && data.place) {
        onSelect?.(data.place)
      } else {
        // Fallback — at least emit the raw description
        onSelect?.({
          formattedAddress: pred.description || pred.mainText,
          city: '', state: '', pincode: '', placeId: pred.placeId,
        })
      }
    } catch {
      onSelect?.({ formattedAddress: pred.description || pred.mainText, placeId: pred.placeId, city: '', state: '', pincode: '' })
    }
  }

  function onKeyDown(e) {
    if (!open || items.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(items.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(0, h - 1)) }
    else if (e.key === 'Enter' && highlight >= 0) { e.preventDefault(); choose(items[highlight]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          id={id}
          value={value}
          onChange={(e) => { onChange?.(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className="w-full h-11 pl-9 pr-9 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 animate-spin" />
        ) : value ? (
          <button type="button" onClick={() => { onChange?.(''); setItems([]) }}
            aria-label="Clear address"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100">
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {open && (loading || items.length > 0) && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          {loading && items.length === 0 && (
            <div className="px-3 py-2.5 text-xs text-slate-500 inline-flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" /> Searching addresses…
            </div>
          )}
          <ul role="listbox" className="max-h-72 overflow-y-auto">
            {items.map((p, i) => (
              <li key={p.placeId || i} role="option" aria-selected={highlight === i}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => choose(p)}
                  className={cn(
                    'w-full text-left px-3 py-2.5 flex items-start gap-2 border-b border-slate-50 last:border-b-0 transition',
                    highlight === i ? 'bg-blue-50' : 'hover:bg-slate-50'
                  )}
                >
                  <MapPin className="h-4 w-4 mt-0.5 text-slate-400 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900 truncate">{p.mainText || p.description}</span>
                    {p.secondaryText && (
                      <span className="block text-xs text-slate-500 truncate">{p.secondaryText}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 text-right">
            powered by OlaMaps
          </div>
        </div>
      )}
    </div>
  )
}
