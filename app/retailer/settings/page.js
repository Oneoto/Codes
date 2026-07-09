'use client'

/**
 * Retailer Settings — /retailer/settings
 *
 * Two panels:
 *   1. Profile & Business — name, mobile, business name (email is read-only)
 *   2. Change Password    — current + new password with confirmation
 *
 * Uses:
 *   PATCH /api/auth/profile
 *   POST  /api/auth/change-password
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Settings, User, Mail, Phone, Building2, KeyRound, Save, ChevronRight,
  CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck, LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAuthUser } from '@/hooks/use-auth-user'
import BankDetailsPanel from '@/components/settings/BankDetailsPanel'

export default function SettingsPage() {
  const { user, loading, refresh } = useAuthUser()

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Settings</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <Settings className="h-6 w-6 text-blue-600" /> Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">Manage your account, business details and password.</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
        </div>
      ) : (
        <>
          <ProfilePanel user={user} onSaved={refresh} />
          <BankDetailsPanel role="retailer" title="Refund Details" />
          <PasswordPanel />
          <DangerZone />
        </>
      )}
    </div>
  )
}

/* ---------------- Profile Panel ---------------- */
function ProfilePanel({ user, onSaved }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    businessName: user?.businessName || '',
    mobile: user?.mobile || '',
  })
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  useEffect(() => {
    if (user) setForm({
      name: user.name || '',
      businessName: user.businessName || '',
      mobile: user.mobile || '',
    })
  }, [user])

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); setFlash({ type: '', msg: '' }) }

  async function save(e) {
    e.preventDefault()
    setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          businessName: form.businessName,
          mobile: (form.mobile || '').replace(/\D/g, '').slice(-10),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) setFlash({ type: 'error', msg: data.error || 'Could not save.' })
      else { setFlash({ type: 'success', msg: 'Profile updated successfully.' }); onSaved?.() }
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setSaving(false) }
  }

  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <PanelHeader
          icon={User}
          title="Profile & Business"
          subtitle="Update your personal and business information."
        />

        <form onSubmit={save} className="mt-5 grid sm:grid-cols-2 gap-4">
          <Field label="Full Name" icon={User} required>
            <input value={form.name} onChange={(e) => set('name', e.target.value)}
              placeholder="Your full name" required className="tf" />
          </Field>

          <Field label="Email" icon={Mail} hint="Email cannot be changed. Contact support if needed.">
            <input value={user?.email || ''} disabled className="tf bg-slate-50 text-slate-600 cursor-not-allowed" />
          </Field>

          <Field label="Mobile Number" icon={Phone}>
            <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100 overflow-hidden transition">
              <span className="grid place-items-center px-3 bg-slate-50 border-r border-slate-200 text-sm font-semibold text-slate-700">+91</span>
              <input value={form.mobile}
                onChange={(e) => set('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                type="tel" inputMode="numeric" placeholder="98765 43210"
                className="flex-1 h-11 px-3 outline-none text-sm bg-white" />
            </div>
          </Field>

          <Field label="Business Name" icon={Building2}>
            <input value={form.businessName} onChange={(e) => set('businessName', e.target.value)}
              placeholder="Your shop / firm name" className="tf" />
          </Field>

          <div className="sm:col-span-2 flex items-center justify-between gap-3 flex-wrap">
            <FlashMessage flash={flash} />
            <Button type="submit" disabled={saving}
              className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-70">
              {saving ? 'Saving…' : (<><Save className="h-4 w-4 mr-2" /> Save changes</>)}
            </Button>
          </div>

          <style dangerouslySetInnerHTML={{ __html: `
            .tf { width:100%; height:44px; padding:0 12px; border-radius:12px; border:1px solid #e2e8f0;
                  background:#fff; color:#0f172a; font-size:14px; outline:none;
                  transition: border-color .15s, box-shadow .15s; }
            .tf:focus { border-color:#2563eb; box-shadow: 0 0 0 4px rgb(219 234 254); }
          `}} />
        </form>
      </CardContent>
    </Card>
  )
}

/* ---------------- Password Panel ---------------- */
function PasswordPanel() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showCur, setShowCur] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function submit(e) {
    e.preventDefault()
    setFlash({ type: '', msg: '' })
    if (next !== confirm) { setFlash({ type: 'error', msg: 'New password and confirmation do not match.' }); return }
    if (next.length < 8)  { setFlash({ type: 'error', msg: 'New password must be at least 8 characters.' }); return }
    setSaving(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) setFlash({ type: 'error', msg: data.error || 'Failed to change password.' })
      else {
        setFlash({ type: 'success', msg: 'Password changed. Please use it next time you sign in.' })
        setCurrent(''); setNext(''); setConfirm('')
      }
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setSaving(false) }
  }

  const strength = passwordStrength(next)

  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <PanelHeader
          icon={KeyRound}
          title="Change Password"
          subtitle="Choose a strong password with at least 8 characters."
        />
        <form onSubmit={submit} className="mt-5 grid sm:grid-cols-2 gap-4">
          <Field label="Current Password" required className="sm:col-span-2">
            <PwdInput value={current} onChange={setCurrent} show={showCur} onToggle={() => setShowCur((s) => !s)} placeholder="Enter current password" />
          </Field>

          <Field label="New Password" required>
            <PwdInput value={next} onChange={setNext} show={showNew} onToggle={() => setShowNew((s) => !s)} placeholder="Min 8 characters" />
            {next && <StrengthBar strength={strength} />}
          </Field>

          <Field label="Confirm New Password" required>
            <PwdInput value={confirm} onChange={setConfirm} show={showNew} onToggle={() => setShowNew((s) => !s)} placeholder="Re-enter new password" />
            {confirm && next !== confirm && (
              <div className="mt-1 text-[11px] text-red-600 inline-flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> Passwords do not match
              </div>
            )}
          </Field>

          <div className="sm:col-span-2 flex items-center justify-between gap-3 flex-wrap">
            <FlashMessage flash={flash} />
            <Button type="submit" disabled={saving || !current || !next || next !== confirm}
              className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Updating…' : (<><KeyRound className="h-4 w-4 mr-2" /> Update password</>)}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/* ---------------- Danger Zone ---------------- */
function DangerZone() {
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    window.location.href = '/login'
  }
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <PanelHeader
          icon={ShieldCheck}
          title="Session"
          subtitle="Sign out of your account on this device."
        />
        <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-slate-600 max-w-md">
            Logging out will clear your session cookie. You&apos;ll be redirected to the login page.
          </div>
          <Button onClick={logout} variant="outline" className="rounded-xl h-11 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300">
            <LogOut className="h-4 w-4 mr-2" /> Log out
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/* ---------------- helpers ---------------- */

function PanelHeader({ icon: Icon, title, subtitle }) {
  return (
    <div>
      <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
        <Icon className="h-4 w-4 text-slate-500" /> {title}
      </h2>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
  )
}

function Field({ label, required, icon: Icon, hint, className, children }) {
  return (
    <label className={cn('block', className)}>
      <div className="mb-1 text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
        {Icon && <Icon className="h-3 w-3 text-slate-400" />}
        {label}{required && <span className="text-red-500">*</span>}
      </div>
      {children}
      {hint && <div className="mt-1 text-[11px] text-slate-500">{hint}</div>}
    </label>
  )
}

function PwdInput({ value, onChange, show, onToggle, placeholder }) {
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="new-password"
        className="w-full h-11 pl-3 pr-10 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
      />
      <button type="button" onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

function passwordStrength(pwd) {
  let s = 0
  if (pwd.length >= 8) s++
  if (pwd.length >= 12) s++
  if (/[A-Z]/.test(pwd)) s++
  if (/[0-9]/.test(pwd)) s++
  if (/[^A-Za-z0-9]/.test(pwd)) s++
  return Math.min(4, s)
}

function StrengthBar({ strength }) {
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500']
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn('h-1 flex-1 rounded-full', i <= strength - 1 ? colors[strength] : 'bg-slate-200')} />
        ))}
      </div>
      <div className="mt-1 text-[10px] text-slate-500 flex items-center gap-1">
        <ShieldCheck className="h-3 w-3" /> {labels[strength]}
      </div>
    </div>
  )
}

function FlashMessage({ flash }) {
  return (
    <AnimatePresence>
      {flash.msg && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={cn('inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs',
            flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          )}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {flash.msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
