'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Search, Menu, ChevronDown, User, Settings, LifeBuoy, LogOut, ShoppingCart } from 'lucide-react'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { RETAILER_NAV, SELLER_NAV, ADMIN_NAV } from '@/lib/dashboard/nav'
import { useCart } from '@/hooks/use-cart'

function Breadcrumb({ pathname }) {
  const seg = (pathname || '').split('/').filter(Boolean)
  const isSeller = seg[0] === 'seller'
  const isAdmin  = seg[0] === 'admin'
  const nav = isAdmin ? ADMIN_NAV : isSeller ? SELLER_NAV : RETAILER_NAV
  const roleLabel = isAdmin ? 'Super Admin' : isSeller ? 'Manufacturer' : 'Retailer'
  const current = nav.find((n) => pathname?.startsWith(n.href))
  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-2 text-sm text-slate-500">
      <span className="font-medium">{roleLabel}</span>
      <span className="text-slate-300">/</span>
      <span className="font-semibold text-slate-900">{current?.label || (seg[1] ? seg[1].replace(/-/g, ' ') : 'Dashboard')}</span>
    </nav>
  )
}

export default function TopNavbar({ user, onOpenMobileMenu, showCart = true }) {
  const pathname = usePathname()
  const router = useRouter()
  const [q, setQ] = useState('')
  const { totalCount: cartCount } = useCart()

  // Role-aware account links — the same TopNavbar is shared across admin /
  // seller / retailer shells, so each menu item resolves to the right
  // dashboard-scoped route based on the current pathname.
  const rolePrefix =
    pathname?.startsWith('/admin')    ? '/admin'    :
    pathname?.startsWith('/seller')   ? '/seller'   :
    pathname?.startsWith('/retailer') ? '/retailer' :
    '/seller'
  const settingsHref = `${rolePrefix}/settings`
  // Support opens the user's mail client with a pre-filled subject + a body
  // that carries the signed-in email so our support desk can identify them.
  const supportSubject = encodeURIComponent('Procur support — need help')
  const supportBody    = encodeURIComponent(
    `Hi Procur team,\n\n[Describe your issue here]\n\n— ${user?.name || ''}${user?.email ? ` (${user.email})` : ''}`,
  )
  const supportHref = `mailto:support@procur.in?subject=${supportSubject}&body=${supportBody}`

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-20 h-[72px] bg-white/80 backdrop-blur-xl border-b border-slate-200">
      <div className="h-full flex items-center gap-3 px-4 md:px-6">
        <button onClick={onOpenMobileMenu} className="lg:hidden h-10 w-10 grid place-items-center rounded-lg hover:bg-slate-100">
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden md:block">
          <Breadcrumb pathname={pathname} />
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="ml-auto md:ml-8 flex-1 max-w-xl relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            aria-label="Global search"
            placeholder="Search products, suppliers or brands…"
            className="w-full h-10 pl-10 pr-16 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none text-sm placeholder-slate-400"
          />
          <kbd className="hidden md:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-semibold text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.5">⌘K</kbd>
        </form>

        <div className="ml-auto flex items-center gap-1">
          {showCart && (
            <Link
              href="/retailer/cart"
              aria-label="Cart"
              className="relative h-10 w-10 grid place-items-center rounded-xl hover:bg-slate-100"
            >
              <ShoppingCart className="h-5 w-5 text-slate-700" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold grid place-items-center shadow">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </Link>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="ml-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1.5 pr-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white font-bold text-sm">
                  {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">{user?.name || 'Retailer'}</div>
                  <div className="text-[10px] text-slate-500 truncate max-w-[140px]">{user?.email || 'signed in'}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="text-sm font-semibold text-slate-900 truncate">{user?.name || 'Retailer'}</div>
                <div className="text-xs text-slate-500 truncate">{user?.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={settingsHref}><User className="h-4 w-4 mr-2" /> Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={settingsHref}><Settings className="h-4 w-4 mr-2" /> Business Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={supportHref}><LifeBuoy className="h-4 w-4 mr-2" /> Support</a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-red-600 focus:text-red-700">
                <LogOut className="h-4 w-4 mr-2" /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

function IconBtn({ children, badge, label }) {
  return (
    <button aria-label={label} className="relative h-10 w-10 grid place-items-center rounded-xl hover:bg-slate-100">
      {children}
      {badge ? <span className="absolute top-1.5 right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold grid place-items-center">{badge}</span> : null}
    </button>
  )
}
