'use client'
export const dynamic = 'force-dynamic';
/**
 * /reset-password?token=xxx
 * Validates token → prompts new password → confirms → logs user in.
 */
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Lock, Eye, EyeOff, ArrowRight, ShieldCheck, Loader2, ArrowLeft,
  CheckCircle2, AlertCircle, XCircle, Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const strength = (pw) => {
  let s = 0
  if (!pw) return { score: 0, label: '', color: 'slate' }
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  const labels = ['Too short', 'Weak', 'Okay', 'Good', 'Strong', 'Excellent']
  const colors = ['rose', 'rose', 'amber', 'blue', 'emerald', 'emerald']
  return { score: s, label: labels[s], color: colors[s] }
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-slate-950 text-slate-400 text-sm">Loading…</div>}>
      <ResetPasswordInner />
    </Suspense>
  )
}

function ResetPasswordInner() {
  const params = useSearchParams()
  const router = useRouter()
  const token = params.get('token') || ''

  const [verifyState, setVerifyState] = useState({ status: 'loading' }) // loading|ok|err
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [done, setDone] = useState(false)

  // Verify the token as soon as we have it so we can show "expired" state
  // BEFORE the user starts typing a new password.
  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!token) { setVerifyState({ status: 'err', code: 'INVALID_TOKEN' }); return }
      try {
        const res = await fetch(`/api/auth/reset-password/verify?token=${encodeURIComponent(token)}`)
        const d = await res.json()
        if (cancelled) return
        if (d.ok) setVerifyState({ status: 'ok', email: d.email })
        else setVerifyState({ status: 'err', code: d.code || 'INVALID_TOKEN' })
      } catch { if (!cancelled) setVerifyState({ status: 'err', code: 'NETWORK' }) }
    }
    run()
    return () => { cancelled = true }
  }, [token])

  const st = strength(password)
  const canSubmit = password.length >= 8 && password === confirm && !loading && verifyState.status === 'ok'

  async function submit(e) {
    e?.preventDefault?.()
    setFlash({ type: '', msg: '' })
    if (password.length < 8) { setFlash({ type: 'error', msg: 'Password must be at least 8 characters.' }); return }
    if (password !== confirm) { setFlash({ type: 'error', msg: 'Passwords do not match.' }); return }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const d = await res.json()
      if (d.ok) {
        setDone(true)
        setTimeout(() => router.push('/login'), 3200)
      } else {
        setFlash({ type: 'error', msg: d.error || 'Unable to reset password.' })
        if (d.code === 'EXPIRED' || d.code === 'USED' || d.code === 'INVALID_TOKEN') {
          setVerifyState({ status: 'err', code: d.code })
        }
      }
    } catch (err) {
      setFlash({ type: 'error', msg: 'Network error. Please try again.' })
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 grid lg:grid-cols-2">
      {/* Left brand panel */}
      <aside className="relative hidden lg:flex items-center justify-center overflow-hidden bg-slate-950 text-white p-12">
        <div className="absolute inset-0 opacity-40"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(59,130,246,.65), transparent 45%), radial-gradient(circle at 80% 80%, rgba(168,85,247,.55), transparent 50%)' }} />
        <div className="relative max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur border border-white/20 px-3 py-1.5 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> One last step
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight">
            Choose a strong<br/>
            <span className="bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">new password.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Use 8+ characters. Mix upper and lower case, a number, and a symbol for the strongest protection.
          </p>
        </div>
      </aside>

      {/* Right form */}
      <main className="flex items-center justify-center p-6 md:p-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>

          {verifyState.status === 'loading' && (
            <div className="text-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
              <p className="mt-3 text-sm text-slate-600">Validating your reset link\u2026</p>
            </div>
          )}

          {verifyState.status === 'err' && (
            <InvalidLinkCard code={verifyState.code} />
          )}

          {verifyState.status === 'ok' && !done && (
            <>
              <div className="mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Set a new password</h2>
                {verifyState.email && (
                  <p className="mt-1.5 text-sm text-slate-600">for <span className="font-semibold text-slate-900">{verifyState.email}</span></p>
                )}
              </div>

              <form onSubmit={submit} className="space-y-4">
                {/* New password */}
                <PwdField
                  label="New password"
                  value={password}
                  onChange={setPassword}
                  show={showPw}
                  onToggle={() => setShowPw((s) => !s)}
                  autoFocus
                />
                {/* Meter */}
                {password && (
                  <div>
                    <div className="grid grid-cols-5 gap-1">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div key={i}
                          className={cn(
                            'h-1.5 rounded-full transition-colors',
                            i < st.score
                              ? {
                                  slate: 'bg-slate-200',
                                  rose: 'bg-rose-400',
                                  amber: 'bg-amber-400',
                                  blue: 'bg-blue-500',
                                  emerald: 'bg-emerald-500',
                                }[st.color]
                              : 'bg-slate-200',
                          )} />
                      ))}
                    </div>
                    <div className={cn('mt-1 text-xs font-medium',
                      st.color === 'rose' && 'text-rose-600',
                      st.color === 'amber' && 'text-amber-600',
                      st.color === 'blue' && 'text-blue-600',
                      st.color === 'emerald' && 'text-emerald-600',
                    )}>{st.label}</div>
                  </div>
                )}
                {/* Confirm */}
                <PwdField
                  label="Confirm new password"
                  value={confirm}
                  onChange={setConfirm}
                  show={showPw}
                  onToggle={() => setShowPw((s) => !s)}
                  error={confirm && confirm !== password ? 'Passwords do not match.' : ''}
                />

                {flash.msg && (
                  <div className={cn(
                    'flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm border',
                    flash.type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-900 border-rose-200',
                  )}>
                    {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />}
                    <span>{flash.msg}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-sm font-semibold shadow-lg shadow-blue-600/30"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ShieldCheck className="h-4 w-4" /> Update password</>}
                </Button>
              </form>
            </>
          )}

          {verifyState.status === 'ok' && done && (
            <ResetSuccessCard />
          )}
        </motion.div>
      </main>
    </div>
  )
}

function PwdField({ label, value, onChange, show, onToggle, autoFocus, error }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type={show ? 'text' : 'password'}
          required
          minLength={8}
          maxLength={200}
          autoComplete="new-password"
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'w-full h-12 rounded-xl border pl-10 pr-11 text-sm outline-none transition-all bg-white',
            error ? 'border-red-400 ring-4 ring-red-50' : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
          )}
        />
        <button type="button" onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-lg text-slate-500 hover:text-slate-900">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <div className="mt-1 text-xs text-rose-600">{error}</div>}
    </div>
  )
}

function InvalidLinkCard({ code }) {
  const isExpired = code === 'EXPIRED'
  const isUsed = code === 'USED'
  const heading = isExpired ? 'Link expired' : isUsed ? 'Link already used' : 'Invalid reset link'
  const message = isExpired
    ? 'For your security, reset links are valid for only 60 minutes. Please request a fresh one.'
    : isUsed
      ? 'This link has already been used to reset a password. Request a new one if you need to reset again.'
      : 'This password reset link is invalid. Please request a new one to continue.'
  const Icon = isExpired ? Clock : XCircle
  const iconColor = isExpired ? 'text-amber-600' : 'text-rose-600'
  const bgColor = isExpired ? 'bg-amber-100' : 'bg-rose-100'
  return (
    <div className="text-center">
      <div className={cn('mx-auto h-14 w-14 rounded-2xl grid place-items-center mb-5', bgColor)}>
        <Icon className={cn('h-7 w-7', iconColor)} />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">{heading}</h2>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{message}</p>
      <div className="mt-6 flex flex-col sm:flex-row gap-2">
        <Link href="/forgot-password" className="flex-1">
          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">Request a new link</Button>
        </Link>
        <Link href="/login" className="flex-1">
          <Button variant="outline" className="w-full">Back to sign in</Button>
        </Link>
      </div>
    </div>
  )
}

function ResetSuccessCard() {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 grid place-items-center mb-5">
        <CheckCircle2 className="h-7 w-7 text-emerald-600" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Password updated</h2>
      <p className="mt-2 text-sm text-slate-600">Redirecting you to sign in\u2026</p>
      <div className="mt-6">
        <Link href="/login">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
            <ArrowRight className="h-4 w-4" /> Go to sign in
          </Button>
        </Link>
      </div>
    </motion.div>
  )
}
