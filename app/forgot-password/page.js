'use client'
/**
 * /forgot-password
 * Enter email → generic success message (enumeration-safe).
 */
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Mail, ArrowRight, ShieldCheck, Loader2, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [submitted, setSubmitted] = useState(false)

  async function onSubmit(e) {
    e?.preventDefault?.()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFlash({ type: 'error', msg: 'Please enter a valid email address.' })
      return
    }
    setLoading(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const d = await res.json()
      if (res.status === 429) {
        setFlash({ type: 'error', msg: d.error || 'Too many requests. Please wait a bit and try again.' })
        return
      }
      // 200 always if not rate-limited. Show the generic success view.
      setSubmitted(true)
    } catch (err) {
      setFlash({ type: 'error', msg: 'Network error. Please try again.' })
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 grid lg:grid-cols-2">
      {/* Left panel — brand + reassurance */}
      <aside className="relative hidden lg:flex items-center justify-center overflow-hidden bg-slate-950 text-white p-12">
        <div className="absolute inset-0 opacity-40"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(59,130,246,.65), transparent 45%), radial-gradient(circle at 80% 80%, rgba(168,85,247,.55), transparent 50%)' }} />
        <div className="relative max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur border border-white/20 px-3 py-1.5 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> Enterprise-grade account security
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight">
            Forgot your password?<br/>
            <span className="bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">We’ll help you back in.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Enter the email you use for Procur. If we find a matching account, we’ll send a one-time reset link that’s valid for the next 60 minutes.
          </p>
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Single-use, hash-stored token</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Automatic expiry in 60 min</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Confirmation email after every change</li>
          </ul>
        </div>
      </aside>

      {/* Right panel — form */}
      <main className="flex items-center justify-center p-6 md:p-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>

          {!submitted ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Reset your password</h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  We’ll email you a secure link to create a new password.
                </p>
              </div>

              <form onSubmit={onSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className={cn(
                        'w-full h-12 rounded-xl border pl-10 pr-3.5 text-sm outline-none transition-all bg-white',
                        flash.type === 'error'
                          ? 'border-red-400 ring-4 ring-red-50'
                          : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
                      )}
                    />
                  </div>
                </div>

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
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-sm font-semibold shadow-lg shadow-blue-600/30"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" /> Send reset link</>}
                </Button>
              </form>

              <div className="mt-6 text-center text-sm text-slate-500">
                Remember your password?{' '}
                <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-900">Sign in</Link>
              </div>
            </>
          ) : (
            <SuccessCard email={email} onResend={() => setSubmitted(false)} />
          )}
        </motion.div>
      </main>
    </div>
  )
}

function SuccessCard({ email, onResend }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
      className="text-center"
    >
      <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 grid place-items-center mb-5">
        <CheckCircle2 className="h-7 w-7 text-emerald-600" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Check your inbox</h2>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
        If an account exists for <span className="font-semibold text-slate-900">{email}</span>, we’ve emailed you a link to reset your password. It’s valid for 60 minutes.
      </p>
      <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-sm text-slate-600 leading-relaxed">
        <div className="font-semibold text-slate-900 mb-1">Didn’t get the email?</div>
        <ul className="space-y-1 list-disc list-inside">
          <li>Check your spam or promotions folder.</li>
          <li>Make sure the email is the one on your Procur account.</li>
          <li>The link expires in 60 minutes.</li>
        </ul>
      </div>
      <div className="mt-6 flex flex-col sm:flex-row gap-2">
        <Button variant="outline" className="flex-1" onClick={onResend}>Try a different email</Button>
        <Link href="/login" className="flex-1">
          <Button className="w-full bg-slate-900 hover:bg-slate-800 text-white">Back to sign in</Button>
        </Link>
      </div>
    </motion.div>
  )
}
