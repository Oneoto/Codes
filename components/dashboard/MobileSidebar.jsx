'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { X, LogOut } from 'lucide-react'
import { RETAILER_NAV } from '@/lib/dashboard/nav'
import { cn } from '@/lib/utils'

export default function MobileSidebar({ open, onClose }) {
  const pathname = usePathname()
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="lg:hidden fixed inset-0 bg-slate-900/50 z-40 backdrop-blur-sm" />
          <motion.aside
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="lg:hidden fixed left-0 top-0 bottom-0 w-72 bg-white z-50 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between h-16 border-b border-slate-100 px-4">
              <Link href="/" onClick={onClose} className="flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-white border border-slate-100 shadow-sm grid place-items-center overflow-hidden">
                  <img src="/procur-logo.png" alt="Procur" className="h-7 w-7 object-contain" />
                </div>
                <span className="font-bold text-slate-900 text-lg tracking-tight">PROCUR</span>
              </Link>
              <button onClick={onClose} className="h-8 w-8 grid place-items-center rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {RETAILER_NAV.filter((n) => n.group !== 'footer').map((it) => {
                const Icon = it.icon
                const active = pathname?.startsWith(it.href)
                return (
                  <Link key={it.key} href={it.href} onClick={onClose}
                    className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                      active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50')}>
                    <Icon className={cn('h-4 w-4', active ? 'text-blue-600' : 'text-slate-500')} />
                    <span className="flex-1">{it.label}</span>
                    {it.badge ? <span className="text-[10px] font-bold rounded-full bg-blue-600 text-white px-1.5 py-0.5">{it.badge}</span> : null}
                  </Link>
                )
              })}
            </nav>
            <div className="border-t border-slate-100 p-3">
              <button onClick={async () => { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); window.location.href = '/login' }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
