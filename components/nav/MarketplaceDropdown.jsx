'use client'
/**
 * Marketplace mega menu — premium SaaS style.
 *  - White bg, rounded-20, soft shadow, light border, 32px padding
 *  - 4 groups (BUY / SELL / SERVICES / LEARN) laid out in a 2-column grid on
 *    desktop, single column on tablet.  Each item shows a Lucide icon, label,
 *    and a one-line description.
 *  - Framer Motion fade + slide-down entry.
 *  - Opens on HOVER (desktop w/ hover capability) AND on CLICK (touch/mobile).
 *  - Full keyboard support: Escape closes, arrow keys move between items.
 */
import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import NavItem from './NavItem'
import { MARKETPLACE_GROUPS } from './nav-config'

const HOVER_CLOSE_DELAY = 140

export default function MarketplaceDropdown({ activeHref = '', invert = false }) {
  const [open, setOpen] = useState(false)
  const [supportsHover, setSupportsHover] = useState(true)
  const closeTimer = useRef(null)
  const wrapperRef = useRef(null)
  const triggerRef = useRef(null)
  const itemsRef = useRef([])
  const panelId = 'mega-marketplace'

  // Detect coarse (touch) devices — those should use click, not hover.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mql = window.matchMedia('(hover: hover) and (pointer: fine)')
    const set = () => setSupportsHover(mql.matches)
    set()
    mql.addEventListener('change', set)
    return () => mql.removeEventListener('change', set)
  }, [])

  // Escape + click-outside handling.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus() } }
    const onClick = (e) => { if (!wrapperRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [open])

  const cancelClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null } }
  const scheduleClose = () => { cancelClose(); closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY) }
  useEffect(() => cancelClose, [])

  const onMouseEnter = () => { if (supportsHover) { cancelClose(); setOpen(true) } }
  const onMouseLeave = () => { if (supportsHover) scheduleClose() }

  const flat = MARKETPLACE_GROUPS.flatMap((g) => g.items)
  const focusItem = (idx) => { const el = itemsRef.current[(idx + flat.length) % flat.length]; el?.focus() }

  const onTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); setOpen(true); setTimeout(() => focusItem(0), 30)
    } else if (e.key === 'Escape') { setOpen(false) }
  }

  const onItemKeyDown = useCallback((idx) => (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(idx + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(idx - 1) }
    else if (e.key === 'Home') { e.preventDefault(); focusItem(0) }
    else if (e.key === 'End') { e.preventDefault(); focusItem(flat.length - 1) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); triggerRef.current?.focus() }
  }, [flat.length])

  const active = flat.some((i) => i.href === activeHref)

  return (
    <div ref={wrapperRef} className="relative" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      <NavItem
        ref={triggerRef}
        as="button"
        active={active}
        invert={invert}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onTriggerKeyDown}
        ariaHaspopup="true"
        ariaExpanded={open}
        ariaControls={panelId}
        data-state={open ? 'open' : 'closed'}
        trailing={<ChevronDown className={cn('h-4 w-4 group-hover:text-blue-600', invert ? 'text-white/80' : 'text-slate-500')} />}
      >
        Marketplace
      </NavItem>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="menu"
            aria-label="Marketplace navigation"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'absolute left-1/2 top-[calc(100%+10px)] -translate-x-1/2',
              'w-[min(920px,calc(100vw-32px))] p-8 rounded-[20px] bg-white border border-slate-200',
              'shadow-[0_1px_2px_rgba(15,23,42,.04),0_18px_60px_-15px_rgba(15,23,42,.18)]',
              'z-50',
            )}
          >
            {/* Invisible hover bridge above so pointer doesn't drop between trigger and panel */}
            <span aria-hidden="true" className="absolute -top-3 left-0 right-0 h-3" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {MARKETPLACE_GROUPS.map((group) => (
                <MegaGroup key={group.key} group={group} activeHref={activeHref}
                  onItemKeyDown={onItemKeyDown}
                  registerItem={(el, item) => { itemsRef.current[flat.findIndex((f) => f.key === item.key)] = el }}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MegaGroup({ group, activeHref, onItemKeyDown, registerItem, onNavigate }) {
  return (
    <div>
      <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-slate-400 mb-3 px-1">{group.label}</div>
      <ul className="space-y-1" role="none">
        {group.items.map((item, idx) => {
          const Icon = item.icon
          const isActive = activeHref === item.href
          return (
            <li key={item.key} role="none">
              <a
                ref={(el) => registerItem(el, item)}
                href={item.href}
                role="menuitem"
                aria-current={isActive ? 'page' : undefined}
                onClick={onNavigate}
                onKeyDown={onItemKeyDown(idx)}
                className={cn(
                  'group flex items-start gap-3 rounded-xl p-3 outline-none transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1',
                  isActive ? 'bg-blue-50' : 'hover:bg-slate-50',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-10 w-10 shrink-0 grid place-items-center rounded-xl transition-colors',
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 group-hover:bg-blue-600 group-hover:text-white',
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-sm font-semibold', isActive ? 'text-blue-700' : 'text-slate-900 group-hover:text-blue-700')}>
                    {item.label}
                  </span>
                  {item.description && (
                    <span className="mt-0.5 block text-xs text-slate-500 leading-relaxed">{item.description}</span>
                  )}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
