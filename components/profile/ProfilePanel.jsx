'use client'

/**
 * ProfilePanel — shared client component used by
 *   /seller/profile   → <ProfilePanel />
 *   /retailer/profile → <ProfilePanel />
 *   /admin/profile    → (optional)
 *
 * Handles personal info edits (name / mobile / avatar / bio) + password
 * change.  Business + KYC fields intentionally live elsewhere (Business
 * Settings).
 */
import { useEffect, useState } from 'react'
import { User, Phone, Save, Loader2, CheckCircle2, ImageIcon, Lock, Mail, Building2, Shield } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export default function ProfilePanel() {
  const [user, setUser]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [pwSaving, setPwSaving] = useState(false)
  const [form, setForm]         = useState({ name: '', mobile: '', avatarUrl: '', bio: '' })
  const [pw, setPw]             = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/user/profile', { credentials: 'include' })
        const d = await r.json()
        if (r.ok && d.ok) {
          setUser(d.user)
          setForm({
            name: d.user.name || '',
            mobile: d.user.mobile || '',
            avatarUrl: d.user.avatarUrl || '',
            bio: d.user.bio || '',
          })
        }
      } catch {} finally { setLoading(false) }
    })()
  }, [])

  async function saveProfile() {
    setSaving(true)
    try {
      const r = await fetch('/api/user/profile', {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const d = await r.json()
      if (r.ok && d.ok) { setUser(d.user); toast.success('Profile updated') }
      else toast.error(d.error || 'Update failed')
    } catch { toast.error('Network error') } finally { setSaving(false) }
  }

  async function changePassword() {
    if (pw.newPassword !== pw.confirmPassword) { toast.error('New passwords do not match'); return }
    if (pw.newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setPwSaving(true)
    try {
      const r = await fetch('/api/user/change-password', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pw),
      })
      const d = await r.json()
      if (r.ok && d.ok) { setPw({ currentPassword: '', newPassword: '', confirmPassword: '' }); toast.success('Password changed') }
      else toast.error(d.error || 'Change failed')
    } catch { toast.error('Network error') } finally { setPwSaving(false) }
  }

  if (loading) {
    return <div className="p-10 text-slate-500 inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading profile…</div>
  }
  if (!user) {
    return <div className="p-10 text-slate-500">Could not load profile.</div>
  }

  const initial = (form.name || user.email || 'U').trim().charAt(0).toUpperCase()

  return (
    <div className="p-4 md:p-6 space-y-5 md:space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <User className="h-6 w-6 text-slate-500" /> My Profile
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Personal information used across your Procur account. Business, KYC and storefront details live in <b>Business Settings</b>.
        </p>
      </div>

      {/* Personal info card */}
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-5 md:p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">Personal information</h2>

          <div className="flex items-start gap-5">
            <div className="h-20 w-20 rounded-2xl bg-white ring-4 ring-white shadow-md overflow-hidden grid place-items-center shrink-0 border border-slate-200">
              {form.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full grid place-items-center bg-gradient-to-br from-orange-500 to-pink-500 text-white text-2xl font-bold">{initial}</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs uppercase tracking-widest font-bold text-slate-500 flex items-center gap-1.5"><ImageIcon className="h-3 w-3" /> Avatar URL</div>
              <input value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                placeholder="https://… image URL for your avatar"
                className="mt-1.5 w-full h-10 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              <div className="text-[11px] text-slate-500 mt-1">Paste a public image URL. File upload coming soon.</div>
            </div>
          </div>

          <div className="mt-5 grid md:grid-cols-2 gap-4">
            <Field label="Full name" icon={User}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </Field>
            <Field label="Mobile" icon={Phone}>
              <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="10-digit mobile"
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </Field>
            <Field label="Email (read-only)" icon={Mail}>
              <input value={user.email || ''} disabled
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 px-3 text-sm" />
            </Field>
            <Field label="Role" icon={Shield}>
              <div className="h-11 flex items-center gap-2 px-3">
                <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 uppercase tracking-widest text-[10px]">{user.role}</Badge>
                {user.verified && <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-[10px]">Verified</Badge>}
              </div>
            </Field>
          </div>

          <div className="mt-4">
            <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Short bio</div>
            <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="A one-line intro shown on your storefront if you're a manufacturer."
              maxLength={500}
              className="mt-1.5 w-full min-h-[80px] rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            <div className="text-[11px] text-slate-400 text-right mt-0.5">{(form.bio || '').length}/500</div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            <Button onClick={saveProfile} disabled={saving} className="rounded-xl bg-slate-900 hover:bg-slate-800">
              {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</> : <><Save className="h-4 w-4 mr-2" /> Save profile</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Password card */}
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-5 md:p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4 inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" /> Change password
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            <Field label="Current password">
              <input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                autoComplete="current-password"
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </Field>
            <Field label="New password">
              <input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                autoComplete="new-password"
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </Field>
            <Field label="Confirm new password">
              <input type="password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                autoComplete="new-password"
                className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </Field>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">Min 8 characters. You&rsquo;ll stay signed in after the change.</p>
            <Button onClick={changePassword} disabled={pwSaving || !pw.newPassword} className="rounded-xl bg-slate-900 hover:bg-slate-800">
              {pwSaving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</> : <><CheckCircle2 className="h-4 w-4 mr-2" /> Update password</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Business settings pointer */}
      <Card className="rounded-2xl border-slate-200 shadow-sm bg-blue-50/30">
        <CardContent className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 grid place-items-center ring-1 ring-blue-200">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm">Business &amp; KYC settings</div>
              <div className="text-xs text-slate-500">Update GST, PAN, address, storefront branding, and payout details.</div>
            </div>
          </div>
          <Button asChild variant="outline" className="rounded-xl">
            <a href={user.role === 'retailer' ? '/retailer/settings' : user.role === 'admin' ? '/admin/settings' : '/seller/settings'}>Open Business Settings</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function Field({ label, icon: Icon, children }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-widest font-bold text-slate-500 flex items-center gap-1.5">
        {Icon && <Icon className="h-3 w-3" />} {label}
      </div>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}
