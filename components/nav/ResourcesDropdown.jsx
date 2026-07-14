'use client'
/**
 * Compact Resources dropdown.
 *  - Rounded corners, soft shadow, hover highlight.
 *  - Fully keyboard accessible: arrow-up/down, Home/End, Escape.
 *  - Opens on hover (desktop) and on click (touch).
 */
import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import NavItem from './NavItem'
import { RESOURCE_ITEMS } from './nav-config'

const HOVER_CLOSE_DELAY = 140

export default function ResourcesDropdown({ activeHref = '', invert = false }) {
  const [open, setOpen] = useState(false)
  const [supportsHover, setSupportsHover] = useState(true)
  const closeTimer = useRef(null)
  const wrapperRef = useRef(null)
  const triggerRef = useRef(null)
  const itemsRef = useRef([])
  const panelId = 'menu-resources'

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mql = window.matchMedia('(hover: hover) and (pointer: fine)')
    const set = () => setSupportsHover(mql.matches)
    set()
    mql.addEventListener('change', set)
    return () => mql.removeEventListener('change', set)
  }, [])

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

  const focusItem = (idx) => { const el = itemsRef.current[(idx + RESOURCE_ITEMS.length) % RESOURCE_ITEMS.length]; el?.focus() }

  const onTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); setOpen(true); setTimeout(() => focusItem(0), 30)
    } else if (e.key === 'Escape') { setOpen(false) }
  }

  const onItemKeyDown = useCallback((idx) => (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(idx + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(idx - 1) }
    else if (e.key === 'Home') { e.preventDefault(); focusItem(0) }
    else if (e.key === 'End') { e.preventDefault(); focusItem(RESOURCE_ITEMS.length - 1) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); triggerRef.current?.focus() }
  }, [])

  const active = RESOURCE_ITEMS.some((i) => i.href === activeHref)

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
        Resources
      </NavItem>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="menu"
            aria-label="Resources"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'absolute right-0 top-[calc(100%+10px)]',
              'w-72 p-2 rounded-2xl bg-white border border-slate-200',
              'shadow-[0_1px_2px_rgba(15,23,42,.04),0_16px_40px_-12px_rgba(15,23,42,.18)]',
              'z-50',
            )}
          >
            <span aria-hidden="true" className="absolute -top-3 left-0 right-0 h-3" />
            <ul role="none" className="space-y-0.5">
              {RESOURCE_ITEMS.map((item, idx) => {
                const Icon = item.icon
                const isActive = activeHref === item.href
                return (
                  <li key={item.key} role="none">
                    <a
                      ref={(el) => (itemsRef.current[idx] = el)}
                      href={item.href}
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      onKeyDown={onItemKeyDown(idx)}
                      className={cn(
                        'group flex items-start gap-3 rounded-xl p-2.5 outline-none transition-colors',
                        'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1',
                        isActive ? 'bg-blue-50' : 'hover:bg-slate-50',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-9 w-9 shrink-0 grid place-items-center rounded-lg transition-colors',
                          isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-blue-600 group-hover:text-white',
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm font-semibold', isActive ? 'text-blue-700' : 'text-slate-900 group-hover:text-blue-700')}>
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="mt-0.5 block text-[11px] text-slate-500 leading-snug">{item.description}</span>
                        )}
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
