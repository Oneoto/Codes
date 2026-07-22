'use client'
/**
 * Procur Landing Page Header.
 *
 * Preserves the ORIGINAL header shell (fixed positioning, glass-on-scroll,
 * rounded pill container, logo dimensions, container widths, responsive
 * breakpoints).  Only the *contents* of the primary nav are refactored:
 *
 *   Left       Logo
 *   Center     Home  ·  Marketplace ▾  ·  Creator Connect (New)  ·  Resources ▾
 *   Right      Login (ghost)  ·  Get Started (primary)   ·  Mobile menu button
 *
 * All dropdowns are keyboard accessible, respect (hover: hover), and animate
 * via Framer Motion.  Active state auto-detects section-in-view via
 * IntersectionObserver.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import NavItem from './NavItem'
import MarketplaceDropdown from './MarketplaceDropdown'
import ResourcesDropdown from './ResourcesDropdown'
import CreatorConnectItem from './CreatorConnectItem'
import UserActions from './UserActions'
import MobileDrawer from './MobileDrawer'
import { useActiveHash } from './useActiveHash'
import { resolveBreadcrumbs } from './nav-config'

export default function Header({ showBreadcrumbs = false, invert = false }) {
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const active = useActiveHash()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const crumbs = showBreadcrumbs ? resolveBreadcrumbs(active) : []

  return (
    <>
      {/* Skip link — WCAG AA */}
      <a href="#home" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:bg-blue-600 focus:text-white focus:px-3 focus:py-1.5 focus:rounded-md focus:shadow-lg">
        Skip to main content
      </a>

      <header
        className={cn('fixed inset-x-0 top-0 z-50 transition-all duration-300', scrolled ? 'py-2' : 'py-4')}
      >
        <div className="container">
          <div
            className={cn(
              'mx-auto flex items-center justify-between rounded-2xl px-4 md:px-6 transition-all duration-300',
              scrolled
                ? (invert
                    ? 'bg-slate-900/70 backdrop-blur-md shadow-soft border border-white/10 py-2.5'
                    : 'glass shadow-soft py-2.5')
                : 'bg-transparent py-3',
            )}
          >
            {/* Left — Logo (preserved). Always route to home '/' so it works from any sub-page. */}
            <Link href="/" aria-label="Procur home" className="flex items-center gap-2 group outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-2xl">
              <div className="relative h-14 w-14 rounded-2xl bg-white grid place-items-center shadow-soft border border-slate-100 overflow-hidden transition-transform group-hover:scale-105">
                <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
              </div>
            </Link>

            {/* Center — Primary nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
              <NavItem href="/#home" active={active === '#home' || active === '/'} invert={invert}>Home</NavItem>
              <MarketplaceDropdown activeHref={active} invert={invert} />
              <CreatorConnectItem active={active === '#creator-connect'} invert={invert} />
              <ResourcesDropdown activeHref={active} invert={invert} />
            </nav>

            {/* Right — Actions */}
            <div className="flex items-center gap-2">
              <UserActions invert={invert} />
              <button
                type="button"
                className={cn(
                  'lg:hidden h-10 w-10 grid place-items-center rounded-lg shadow-soft focus-visible:ring-2 focus-visible:ring-blue-500 outline-none',
                  invert ? 'bg-white/10 text-white border border-white/20 hover:bg-white/20' : 'bg-white',
                )}
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation"
                aria-expanded={drawerOpen}
                aria-controls="mobile-drawer"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Breadcrumbs (only visible when explicitly enabled by consumer, e.g. sub-pages) */}
          {crumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="mt-2 px-2">
              <ol className="flex items-center gap-1.5 text-xs text-slate-500">
                <li><a href="/#home" className="hover:text-blue-700">Home</a></li>
                {crumbs.map((c, i) => (
                  <li key={c.href} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="text-slate-300">/</span>
                    <a href={c.href} className={cn(i === crumbs.length - 1 ? 'text-slate-800 font-semibold' : 'hover:text-blue-700')} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} activeHref={active} />
    </>
  )
}
