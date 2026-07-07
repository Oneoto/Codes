'use client'

/**
 * Lightweight polling hook that exposes RFQ counts (total + pending) for the
 * signed-in retailer. Used by the sidebar to show a live badge next to "RFQs".
 */
import { useEffect, useState } from 'react'

export function useRfqCounts({ pollMs = 60000 } = {}) {
  const [counts, setCounts] = useState({ total: 0, pending: 0 })

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const res = await fetch('/api/rfqs/count', { credentials: 'include' })
        if (!res.ok) return
        const data = await res.json()
        if (alive && data.ok) setCounts({ total: data.total, pending: data.pending })
      } catch { /* ignore */ }
    }
    load()
    const t = setInterval(load, pollMs)
    // Refresh on tab focus
    const onFocus = () => load()
    window.addEventListener('focus', onFocus)
    return () => { alive = false; clearInterval(t); window.removeEventListener('focus', onFocus) }
  }, [pollMs])

  return counts
}
