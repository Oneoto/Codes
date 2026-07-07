'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, LogOut, BadgeCheck } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { RETAILER_NAV } from '@/lib/dashboard/nav'
import { useRfqCounts } from '@/hooks/use-rfq-counts'
import { cn } from '@/lib/utils'

function NavItem({ item, collapsed, active }) {
  const Icon = item.icon
  const link = (
    <Link
      href={item.href}
      aria-label={item.label}
      className={cn(
        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
        active
          ? 'bg-blue-50 text-blue-700 shadow-sm'
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-blue-600' : 'text-slate-500 group-hover:text-slate-700')} />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.badge ? (
        <span className="text-[10px] font-bold uppercase tracking-wider rounded-full bg-blue-600 text-white px-1.5 py-0.5">{item.badge}</span>
      ) : null}
      {active && !collapsed && (
        <motion.span layoutId="active-bar" className="h-4 w-0.5 rounded bg-blue-600" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />
      )}
    </Link>
  )
  if (!collapsed) return link
  return (
    <TooltipProvider delayDuration={80}>
      <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{item.label}</TooltipContent></Tooltip>
    </TooltipProvider>
  )
}

export default function Sidebar({ collapsed, onToggle, business, verified = true }) {
  const pathname = usePathname()
  const rfqCounts = useRfqCounts()
  const nav = RETAILER_NAV.map((n) => {
    if (n.key === 'rfqs') return { ...n, badge: rfqCounts.pending || undefined }
    return n
  })
  const groups = [
    { key: 'main',    label: 'Marketplace', items: nav.filter((n) => n.group === 'main') },
    { key: 'engage',  label: 'Engage',      items: nav.filter((n) => n.group === 'engage') },
    { key: 'finance', label: 'Finance',     items: nav.filter((n) => n.group === 'finance') },
  ]
  const footer = nav.filter((n) => n.group === 'footer')

  return (
    <motion.aside
      layout
      animate={{ width: collapsed ? 76 : 280 }}
      transition={{ type: 'spring', stiffness: 220, damping: 26 }}
      className="hidden lg:flex flex-col shrink-0 bg-white border-r border-slate-200 h-screen sticky top-0 z-30"
    >
      {/* Brand */}
      <div className={cn('flex items-center gap-2 px-4 h-16 border-b border-slate-100', collapsed && 'justify-center px-2')}>
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-white border border-slate-100 shadow-sm grid place-items-center overflow-hidden shrink-0">
            <img src="/procur-logo.png" alt="Procur" className="h-7 w-7 object-contain" />
          </div>
          {!collapsed && <span className="font-bold text-slate-900 text-lg tracking-tight">PROCUR</span>}
        </Link>
        <button onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn('ml-auto h-7 w-7 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100 transition-transform', collapsed && 'rotate-180 ml-0')}>
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Business info */}
      {!collapsed && business && (
        <div className="mx-3 mt-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white font-bold">
            {(business.name || 'R').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 truncate">{business.name}</div>
            <div className="text-[10px] text-slate-500 truncate">Retailer</div>
          </div>
          {verified && (
            <div title="Verified" className="shrink-0">
              <BadgeCheck className="h-4 w-4 text-blue-600" />
            </div>
          )}
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {groups.map((g) => (
          <div key={g.key}>
            {!collapsed && <div className="px-2 mb-1.5 text-[10px] uppercase tracking-widest text-slate-400 font-bold">{g.label}</div>}
            <div className="space-y-0.5">
              {g.items.map((it) => (
                <NavItem key={it.key} item={it} collapsed={collapsed} active={pathname?.startsWith(it.href)} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer nav */}
      <div className="border-t border-slate-100 p-3 space-y-0.5">
        {footer.map((it) => (
          <NavItem key={it.key} item={it} collapsed={collapsed} active={pathname?.startsWith(it.href)} />
        ))}
        <form action="/api/auth/logout" method="post" onSubmit={async (e) => { e.preventDefault(); await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); window.location.href = '/login' }}>
          <button type="submit" className={cn('w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors')} aria-label="Log out">
            <LogOut className="h-4 w-4" />
            {!collapsed && <span>Logout</span>}
          </button>
        </form>
      </div>
    </motion.aside>
  )
}
