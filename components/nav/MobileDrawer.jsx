'use client'
/**
 * Slide-out mobile drawer.
 *  - Enters from the right with a smooth spring.
 *  - Traps focus while open, restores focus on close.
 *  - Escape closes.  Click on backdrop closes.
 *  - Body scroll locked while open.
 *  - Uses <MobileAccordion /> for Marketplace + Resources.
 */
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ArrowRight, Home, Sparkles, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import MobileAccordion from './MobileAccordion'
import { MARKETPLACE_ITEMS, RESOURCE_ITEMS } from './nav-config'

export default function MobileDrawer({ open, onClose, activeHref = '' }) {
  const panelRef = useRef(null)
  const previousFocus = useRef(null)

  // Body scroll lock + escape + focus management.
  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    setTimeout(() => panelRef.current?.querySelector('a,button')?.focus(), 60)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      previousFocus.current?.focus?.()
    }
  }, [open, onClose])

  const isActive = (href) => activeHref === href

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Site navigation">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.aside
            ref={panelRef}
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            className="absolute right-0 top-0 h-full w-[88%] max-w-sm bg-white shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="inline-flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-white border border-slate-100 shadow-sm grid place-items-center overflow-hidden">
                  <img src="/procur-logo.png" alt="Procur" className="h-8 w-8 object-contain" />
                </div>
                <span className="text-base font-bold text-slate-900">Procur</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation"
                className="h-9 w-9 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500 outline-none"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {/* Home */}
              <DrawerLink href="/#home" active={isActive('#home') || isActive('/')} onClose={onClose} icon={<Home className="h-4 w-4" />}>Home</DrawerLink>

              {/* Marketplace accordion */}
              <MobileAccordion title="Marketplace" defaultOpen={MARKETPLACE_ITEMS.some((i) => isActive(i.href))}>
                {MARKETPLACE_ITEMS.map((item) => {
                  const Icon = item.icon
                  return (
                    <DrawerLink key={item.key} href={item.href} active={isActive(item.href)} onClose={onClose} icon={<Icon className="h-4 w-4" />}>
                      {item.label}
                    </DrawerLink>
                  )
                })}
              </MobileAccordion>

              {/* Creator Connect */}
              <DrawerLink href="/creator-connect" active={isActive('/creator-connect')} onClose={onClose} icon={<Sparkles className="h-4 w-4 text-blue-600" />} badge="New">
                Creator Connect
              </DrawerLink>

              {/* Resources accordion */}
              <MobileAccordion title="Resources" defaultOpen={RESOURCE_ITEMS.some((i) => isActive(i.href))}>
                {RESOURCE_ITEMS.map((item) => {
                  const Icon = item.icon
                  return (
                    <DrawerLink key={item.key} href={item.href} active={isActive(item.href)} onClose={onClose} icon={<Icon className="h-4 w-4" />}>
                      {item.label}
                    </DrawerLink>
                  )
                })}
              </MobileAccordion>
            </nav>

            {/* Divider + CTAs */}
            <div className="px-5 py-4 border-t border-slate-100 bg-white space-y-2">
              <Link
                href="/login"
                onClick={onClose}
                className="w-full inline-flex items-center justify-center h-11 rounded-full text-sm font-semibold text-slate-800 border border-slate-200 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-blue-500 outline-none transition-colors"
              >
                Login
              </Link>
              <Link
                href="/get-started"
                onClick={onClose}
                className="w-full inline-flex items-center justify-center gap-1.5 h-11 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_1px_2px_rgba(37,99,235,.35),0_8px_20px_-8px_rgba(37,99,235,.6)] transition-all focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 outline-none"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

function DrawerLink({ href, active, onClose, icon, badge, children }) {
  return (
    <a
      href={href}
      onClick={onClose}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors outline-none',
        'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset',
        active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50',
      )}
    >
      <span className="inline-flex items-center gap-2">
        <span className={cn('h-7 w-7 grid place-items-center rounded-md',
          active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500')}
        >{icon}</span>
        {children}
        {badge && (
          <span className="inline-flex items-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{badge}</span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 text-slate-400" />
    </a>
  )
}
