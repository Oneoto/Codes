'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutDashboard, LogOut, Factory, ShoppingBag, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'

const COPY = {
  '/seller/dashboard': { title: 'Seller Dashboard', desc: 'Manage catalog, orders, buyer inquiries and analytics.', icon: Factory },
  '/buyer/explore':    { title: 'Buyer Explore',    desc: 'Discover verified manufacturers, compare and place bulk orders.', icon: ShoppingBag },
  '/admin/dashboard':  { title: 'Admin Dashboard',  desc: 'Marketplace-wide operations, verification queues and audit.', icon: ShieldCheck },
}

export default function DashboardShell({ pathname }) {
  const [user, setUser] = useState(null)
  const router = useRouter()
  const meta = COPY[pathname] || { title: 'Dashboard', desc: '', icon: LayoutDashboard }

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setUser(j?.user || null))
      .catch(() => {})
  }, [])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    router.push('/login')
    router.refresh()
  }

  const Icon = meta.icon
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-white border border-slate-100 grid place-items-center shadow-sm overflow-hidden">
              <img src="/procur-logo.png" alt="Procur" className="h-7 w-7 object-contain" />
            </div>
          </Link>
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <span className="text-slate-500">Signed in as</span>
                <span className="font-semibold text-slate-900">{user.name || user.email || user.id}</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] uppercase font-bold tracking-wider">{user.role}</span>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={logout} className="rounded-lg">
              <LogOut className="h-3.5 w-3.5 mr-1.5" /> Log out
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-12">
        <div className="max-w-3xl mx-auto text-center">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center shadow-lg shadow-blue-600/30">
            <Icon className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-6 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">{meta.title}</h1>
          <p className="mt-3 text-slate-600">{meta.desc}</p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 shadow-sm px-4 py-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-green-500" /> Authentication is live · middleware protection enabled
          </div>
        </div>
      </main>
    </div>
  )
}
