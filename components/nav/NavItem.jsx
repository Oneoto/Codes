'use client'
/**
 * A polymorphic nav link with hover underline + active pill state.
 * Works for regular anchors, next/link routes, and dropdown triggers.
 *
 * Props:
 *  - href      : string (required for anchor / route)
 *  - active    : boolean (draws the active pill + underline)
 *  - as        : 'a' | 'button' (defaults to 'a')
 *  - onClick   : handler
 *  - children  : label content
 *  - trailing  : optional trailing icon (e.g. ChevronDown)
 *  - badge     : optional pill ("New", "Beta")
 *  - ariaHaspopup, ariaExpanded : for dropdown triggers
 */
import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

const NavItem = forwardRef(function NavItem({
  href, active = false, as = 'a', onClick, onMouseEnter, onMouseLeave, onFocus, onBlur, onKeyDown,
  children, trailing = null, badge = null, className, ariaHaspopup, ariaExpanded, ariaControls, role, tabIndex,
  invert = false,
  ...rest
}, ref) {
  const Tag = as
  const baseCls = cn(
    'group relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg',
    'text-sm font-medium transition-colors duration-200 outline-none',
    'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
    invert
      ? (active
          ? 'text-white bg-white/15'
          : 'text-white/90 hover:text-white hover:bg-white/10')
      : (active
          ? 'text-blue-700 bg-blue-50/70'
          : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'),
    className,
  )
  const commonProps = {
    ref,
    className: baseCls,
    onClick, onMouseEnter, onMouseLeave, onFocus, onBlur, onKeyDown,
    'aria-current': active ? 'page' : undefined,
    'aria-haspopup': ariaHaspopup,
    'aria-expanded': ariaExpanded,
    'aria-controls': ariaControls,
    role, tabIndex,
  }
  const inner = (
    <>
      <span className="relative">{children}</span>
      {badge && (
        <span className="ml-1 inline-flex items-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          {badge}
        </span>
      )}
      {trailing && <span aria-hidden="true" className="transition-transform duration-200 group-data-[state=open]:rotate-180">{trailing}</span>}
      <motion.span
        layoutId="nav-underline"
        className={cn('pointer-events-none absolute left-3 right-3 -bottom-0.5 h-[2px] rounded-full bg-blue-600 origin-left',
          active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100')}
        style={{ transformOrigin: 'left' }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      />
    </>
  )
  if (Tag === 'button') return (<button type="button" {...commonProps} {...rest}>{inner}</button>)
  return (<a href={href} {...commonProps} {...rest}>{inner}</a>)
})

export default NavItem
