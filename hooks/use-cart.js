'use client'

/**
 * Cart hook — localStorage-backed, cross-tab synced via storage events.
 *
 * Item shape (line):
 *   { id, sku, name, image, mrp, moq, color, size, quantity, addedAt }
 *
 * id = `${sku}-${color}-${size}` (uniquely identifies a variant line)
 */
import { useCallback, useEffect, useState } from 'react'
import { computeTotals, FEES } from '@/lib/pricing/fees'

const KEY = 'procur_cart_v1'
export const FIXED_MOQ = 5
export { FEES } from '@/lib/pricing/fees'

function readCart() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function writeCart(items) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items))
  } catch { /* ignore quota errors */ }
  // Notify other components/tabs on the NEXT microtask so we never fan out
  // a setState into other subscribers while React is still committing the
  // caller's own render (fixes “Cannot update a component while rendering
  // a different component” warnings in strict mode).
  if (typeof queueMicrotask === 'function') {
    queueMicrotask(() => {
      try { window.dispatchEvent(new CustomEvent('procur:cart-changed', { detail: { items } })) } catch {}
    })
  } else {
    setTimeout(() => {
      try { window.dispatchEvent(new CustomEvent('procur:cart-changed', { detail: { items } })) } catch {}
    }, 0)
  }
}

function lineId(sku, color, size) {
  return `${sku}::${color || 'default'}::${size || 'default'}`
}

export function useCart() {
  const [items, setItems] = useState([])
  const [hydrated, setHydrated] = useState(false)

  // Hydrate once after mount
  useEffect(() => {
    setItems(readCart())
    setHydrated(true)
    const sync = () => setItems(readCart())
    window.addEventListener('procur:cart-changed', sync)
    window.addEventListener('storage', (e) => { if (e.key === KEY) sync() })
    return () => {
      window.removeEventListener('procur:cart-changed', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const addItem = useCallback((raw) => {
    // Per-size breakdown wins over `quantity` when present — it's the
    // source of truth for products with a carton-based order flow.
    const breakdown = raw.sizeBreakdown && typeof raw.sizeBreakdown === 'object'
      ? Object.fromEntries(
          Object.entries(raw.sizeBreakdown)
            .map(([k, v]) => [k, Math.max(0, Math.round(Number(v) || 0))])
            .filter(([, v]) => v > 0)
        )
      : null
    const breakdownTotal = breakdown ? Object.values(breakdown).reduce((a, b) => a + b, 0) : 0
    const qty = breakdown
      ? breakdownTotal
      : Math.max(FIXED_MOQ, Number(raw.quantity) || FIXED_MOQ)
    // A cart line is unique per (sku, color) when we have a size breakdown
    // — since sizes are embedded in the breakdown itself. Fall back to
    // (sku, color, size) for legacy calls without a breakdown.
    const id = breakdown
      ? lineId(raw.sku, raw.color, 'multi')
      : lineId(raw.sku, raw.color, raw.size)
    const line = {
      id,
      sku: raw.sku,
      slug: raw.slug || null,
      name: raw.name,
      image: raw.image || null,
      mrp: Number(raw.mrp) || 0,
      moq: FIXED_MOQ,
      color: raw.color || null,
      size: raw.size || null,
      leadTime: raw.leadTime || null,
      pairsPerCarton: raw.pairsPerCarton || null,
      sizeBreakdown: breakdown,
      quantity: qty,
      addedAt: new Date().toISOString(),
    }
    setItems((prev) => {
      const existing = prev.find((p) => p.id === id)
      const next = existing
        ? prev.map((p) => {
            if (p.id !== id) return p
            // Merge the size breakdowns instead of stacking a second copy.
            if (breakdown) {
              const merged = { ...(p.sizeBreakdown || {}) }
              for (const [s, n] of Object.entries(breakdown)) {
                merged[s] = (Number(merged[s]) || 0) + n
              }
              const mergedTotal = Object.values(merged).reduce((a, b) => a + b, 0)
              return { ...p, sizeBreakdown: merged, quantity: mergedTotal, addedAt: line.addedAt }
            }
            return { ...p, quantity: p.quantity + qty, addedAt: line.addedAt }
          })
        : [line, ...prev]
      writeCart(next)
      return next
    })
    return line
  }, [])

  const updateQuantity = useCallback((id, quantity) => {
    const q = Math.max(FIXED_MOQ, Number(quantity) || FIXED_MOQ)
    setItems((prev) => {
      const next = prev.map((p) => p.id === id ? { ...p, quantity: q } : p)
      writeCart(next)
      return next
    })
  }, [])

  const removeItem = useCallback((id) => {
    setItems((prev) => {
      const next = prev.filter((p) => p.id !== id)
      writeCart(next)
      return next
    })
  }, [])

  /**
   * Merge-patch a specific cart line. Used by the cart page's "fix drift"
   * action to snap quantity + sizeBreakdown + pairsPerCarton to the values
   * returned by /api/products/verify-cart in one atomic update.
   */
  const updateItem = useCallback((id, patch) => {
    setItems((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
      writeCart(next)
      return next
    })
  }, [])

  const clear = useCallback(() => { setItems([]); writeCart([]) }, [])

  const totalCount = items.reduce((s, it) => s + (it.quantity || 0), 0)
  const totalLines = items.length
  const totals     = computeTotals(items)
  const { subtotal, gst, platformFee, handlingFee, shipping, total } = totals

  return {
    items, totalCount, totalLines,
    subtotal, gst, platformFee, handlingFee, shipping, total,
    hydrated,
    addItem, updateQuantity, updateItem, removeItem, clear,
  }
}
