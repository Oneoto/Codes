'use client'

import { useState } from 'react'
import Sidebar from './Sidebar'
import MobileSidebar from './MobileSidebar'
import TopNavbar from './TopNavbar'
import { usePersistedState } from '@/hooks/use-persisted-state'
import { useAuthUser } from '@/hooks/use-auth-user'

export default function DashboardLayout({ children }) {
  const [collapsed, setCollapsed] = usePersistedState('procur.sidebar.collapsed', false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, loading } = useAuthUser()
  const business = { name: user?.name || 'Your Business' }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} business={business} />
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar user={user} onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-20 lg:pb-8">{children}</main>
      </div>
    </div>
  )
}
