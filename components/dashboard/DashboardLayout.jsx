'use client'

import { useState } from 'react'
import Sidebar from './Sidebar'
import MobileSidebar from './MobileSidebar'
import TopNavbar from './TopNavbar'
import { usePersistedState } from '@/hooks/use-persisted-state'
import { useAuthUser } from '@/hooks/use-auth-user'
import { RETAILER_NAV, SELLER_NAV, ADMIN_NAV, adminNavFor } from '@/lib/dashboard/nav'

const NAV_BY_ROLE = {
  retailer: { nav: RETAILER_NAV, label: 'Retailer',     showCart: true  },
  seller:   { nav: SELLER_NAV,   label: 'Manufacturer', showCart: false },
  admin:    { nav: ADMIN_NAV,    label: 'Super Admin',  showCart: false },
}

export default function DashboardLayout({ children, role = 'retailer' }) {
  const [collapsed, setCollapsed] = usePersistedState('procur.sidebar.collapsed', false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user } = useAuthUser()
  const business = { name: user?.businessName || user?.name || 'Your Business' }
  const cfg = NAV_BY_ROLE[role] || NAV_BY_ROLE.retailer
  // For the admin console, further filter based on whether the signed-in
  // user is a sub-admin — they only see the pages they're allowed to open.
  const nav       = role === 'admin' ? adminNavFor(user?.role) : cfg.nav
  const roleLabel = role === 'admin' && user?.role === 'sub_admin' ? 'Sub-Admin' : cfg.label

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        business={business}
        nav={nav}
        roleLabel={roleLabel}
      />
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar user={user} onOpenMobileMenu={() => setMobileOpen(true)} showCart={cfg.showCart} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-20 lg:pb-8">{children}</main>
      </div>
    </div>
  )
}
