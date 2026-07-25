'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Shield, User, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-slate-950 text-slate-400 text-sm">Loading…</div>}>
      <AdminLoginInner />
    </Suspense>
  )
}

function AdminLoginInner() {
  const router = useRouter()
  const params = useSearchParams()
  // Only accept internal admin paths for `next` — this prevents open-redirect
  // attacks and also breaks the /admin/login → /admin/login redirect loop
  // some users hit after cookie rotation.
  const rawNext = params.get('next') || ''
  const next = (rawNext.startsWith('/admin/') && rawNext !== '/admin/login')
    ? rawNext
    : '/admin/dashboard'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password, remember }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) { setError(data.error || 'Login failed'); return }
      // Belt-and-braces navigation.  On some browsers `location.replace`
      // fires before the browser has finished persisting the Set-Cookie
      // headers → the very next navigation is treated as anonymous and
      // the edge middleware bounces us back to /admin/login.  We first
      // hard-verify the freshly-issued session with the server, then
      // hand off to the router (SPA nav, cookies definitely in place),
      // and only fall back to a full page load if router.replace throws
      // (extremely rare).
      try {
        await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
      } catch {}
      try {
        router.replace(next)
      } catch {
        window.location.replace(next)
      }
      // Belt-and-braces #2: if for any reason the router didn't push us
      // off the login page in 1.5 s, hard-reload to the target.
      setTimeout(() => {
        if (typeof window !== 'undefined' && window.location.pathname === '/admin/login') {
          window.location.replace(next)
        }
      }, 1500)
    } catch { setError('Network error. Please try again.') } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2 bg-slate-950">
      {/* Left — hero */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-12 flex-col justify-between">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 text-white">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 grid place-items-center shadow-lg">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">PROCUR</span>
            <span className="text-xs uppercase tracking-widest text-amber-400 font-bold ml-2">Console</span>
          </div>
        </div>
        <div className="relative z-10 space-y-4 text-white max-w-md">
          <h1 className="text-4xl font-bold leading-tight">Super Admin Console</h1>
          <p className="text-slate-300">Manage users, monitor platform-wide GMV, tune commission &amp; markup, and control marketing campaigns from one place.</p>
          <div className="grid grid-cols-3 gap-3 pt-4">
            {['GMV', 'Payouts', 'Users'].map((t) => (
              <div key={t} className="rounded-xl bg-white/5 border border-white/10 backdrop-blur px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{t}</div>
                <div className="text-white font-bold mt-0.5">Live</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-xs text-slate-500">© {new Date().getFullYear()} Procur. Restricted access.</div>
        {/* Decorative */}
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
      </div>

      {/* Right — form */}
      <div className="grid place-items-center p-6 md:p-10 bg-slate-50">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="lg:hidden mb-8 inline-flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 grid place-items-center shadow"><Shield className="h-5 w-5 text-white" /></div>
            <span className="font-bold text-xl tracking-tight text-slate-900">PROCUR</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Welcome back, Admin</h2>
          <p className="mt-1 text-sm text-slate-500">Sign in with your admin username to access the console.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Username</label>
              <div className="mt-1 relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input value={username} onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. stupidsid" autoComplete="username" required
                  className="w-full h-12 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
              </div>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Password</label>
              <div className="mt-1 relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password" autoComplete="current-password" required
                  className="w-full h-12 pl-9 pr-10 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              Keep me signed in
            </label>
            {error && (
              <div className="inline-flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs w-full">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}
            <Button type="submit" disabled={loading || !username || !password}
              className={cn('w-full h-12 rounded-xl text-base font-semibold bg-slate-900 hover:bg-slate-800 shadow-lg shadow-slate-900/10')}>
              {loading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <ArrowRight className="h-5 w-5 mr-2" />}
              Sign in to Console
            </Button>
            <p className="text-center text-[11px] text-slate-500 pt-2">Restricted to Procur staff. Attempts are rate-limited &amp; logged.</p>
          </form>
        </motion.div>
      </div>
    </div>
  )
}
