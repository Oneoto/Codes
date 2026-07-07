'use client'

import { useEffect, useState } from 'react'

/** Persisted boolean stored under a namespaced key. SSR-safe. */
export function usePersistedState(key, initial) {
  const [value, setValue] = useState(initial)
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw !== null) setValue(JSON.parse(raw))
    } catch {}
    setHydrated(true)
  }, [key])
  useEffect(() => {
    if (!hydrated) return
    try { window.localStorage.setItem(key, JSON.stringify(value)) } catch {}
  }, [key, value, hydrated])
  return [value, setValue, hydrated]
}
