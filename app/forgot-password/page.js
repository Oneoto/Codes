'use client'

/**
 * /forgot-password — request a reset link.
 * Always shows the same "check your inbox" success state to prevent
 * email enumeration — backend does the real work.
 */
import { useState } from 'react'
import Link from 'next/link'
import { Mail, ArrowRight, ArrowLeft, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('')
  const [state, setState]     = useState('idle') // 'idle' | 'sending' | 'done'

  async function submit(e) {
    e.preventDefault()
    if (!email || state !== 'idle') return
    setState('sending')
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
    } catch {}
    // Show success even on network error — same enumeration guard as the API.
    setState('done')
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 grid place-items-center px-4 py-16">
      <div className="w-full max-w-md">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 mb-5 font-semibold">
          <ArrowLeft className="h-4 w-4" /> Back to Sign in
        </Link>

        <Card className="rounded-3xl border-slate-200 shadow-xl">
          <CardContent className="p-6 md:p-8">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-500 text-white grid place-items-center shadow-lg">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Forgot your password?</h1>
            <p className="mt-2 text-sm text-slate-600">
              No worries. Enter the email you signed up with and we&rsquo;ll send a secure reset link. It expires in 60 minutes.
            </p>

            {state === 'done' ? (
              <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-emerald-900">
                <div className="inline-flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5" /> Check your inbox</div>
                <p className="text-sm mt-1 text-emerald-800">
                  If an account exists for <b>{email}</b>, we&rsquo;ve emailed a reset link.
                  It expires in 60 minutes. Didn&rsquo;t get it? Check your spam folder or
                  <button onClick={() => setState('idle')} className="underline ml-1">try again</button>.
                </p>
                <Button asChild className="mt-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white">
                  <Link href="/login">Back to sign in</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block">
                  <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Email</div>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full h-12 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                </label>
                <Button type="submit" disabled={state === 'sending'} className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white font-bold">
                  {state === 'sending'
                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending link…</>
                    : <>Send reset link <ArrowRight className="h-4 w-4 ml-2" /></>}
                </Button>
              </form>
            )}

            <div className="mt-6 text-center text-xs text-slate-500">
              Don&rsquo;t have an account?{' '}
              <Link href="/get-started" className="font-semibold text-blue-700 hover:text-blue-900">Sign up here</Link>.
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
