'use client'
/**
 * Lightweight hook returning the currently "active" nav target.
 *  - For same-page anchor links (e.g. #home, #retailers) we listen to
 *    the URL hash and IntersectionObserver-detected section visibility.
 *  - For real routes we fall back to next/navigation's usePathname().
 * The output is normalised to `#anchor` for anchor sections and to `/route`
 * for actual pages so the header can compare directly against nav-config
 * entries.
 */
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

export function useActiveHash() {
  const pathname = usePathname()
  const [hash, setHash] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sync = () => setHash(window.location.hash || '')
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    // Track landing-page section visibility.
    const anchors = ['home', 'manufacturers', 'retailers', 'categories', 'workflow', 'faq', 'contact',
      'services-warehouse', 'services-quick-delivery', 'creator-connect']
    const nodes = anchors.map((id) => document.getElementById(id)).filter(Boolean)
    if (nodes.length === 0) return
    const io = new IntersectionObserver((entries) => {
      // Pick the section that is most visible.
      const visible = entries.filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible?.target?.id) setHash('#' + visible.target.id)
    }, { rootMargin: '-40% 0px -50% 0px', threshold: [0.15, 0.5, 0.85] })
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [pathname])

  if (pathname && pathname !== '/') return pathname
  return hash || '#home'
}
