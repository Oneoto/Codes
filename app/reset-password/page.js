'use client'

/**
 * /reset-password?token=<uuid> — set a new password.
 * Reads the token from the URL, POSTs to /api/auth/reset-password, then
 * redirects to /login on success.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, ArrowRight, ArrowLeft, Loader2, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function ResetPasswordPage() {
  const router = useRouter()
  const sp = useSearchParams()
  const token = sp.get('token') || ''

  const [pw, setPw]         = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, setState]   = useState('idle')  // 'idle' | 'saving' | 'done'
  const [err, setErr]       = useState('')
  const [tokenState, setTokenState] = useState('checking') // 'checking' | 'valid' | 'invalid'
  const [tokenMsg, setTokenMsg]     = useState('')

  useEffect(() => {
    if (!token) {
      setTokenState('invalid')
      setTokenMsg('Missing reset token. Please use the link from your email.')
      return
    }
    ;(async () => {
      try {
        const r = await fetch(`/api/auth/reset-password/verify?token=${encodeURIComponent(token)}`)
        const d = await r.json()
        if (r.ok && d.ok) setTokenState('valid')
        else {
          setTokenState('invalid')
          setTokenMsg(
            d.code === 'EXPIRED' ? 'This reset link has expired. Please request a new one.' :
            d.code === 'USED'    ? 'This link has already been used. Request a fresh one.' :
                                   'This reset link is invalid. Please request a new one.'
          )
        }
      } catch {
        // Network hiccup — let the user try submitting; server will re-validate.
        setTokenState('valid')
      }
    })()
  }, [token])

  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (pw.length < 8) { setErr('Password must be at least 8 characters.'); return }
    if (pw !== confirm) { setErr('Passwords do not match.'); return }
    setState('saving')
    try {
      const r = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: pw }),
      })
      const d = await r.json()
      if (r.ok && d.ok) {
        setState('done')
        setTimeout(() => router.push('/login?reset=1'), 1800)
      } else {
        setErr(d.error || 'Could not reset password. Please try again.')
        setState('idle')
      }
    } catch {
      setErr('Network error. Please try again.')
      setState('idle')
    }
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
            <h1 className="mt-5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Set a new password</h1>
            <p className="mt-2 text-sm text-slate-600">Pick something strong — at least 8 characters. You&rsquo;ll be redirected to sign in once done.</p>

            {tokenState === 'checking' ? (
              <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-5 text-slate-700 text-sm inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying your reset link&hellip;
              </div>
            ) : tokenState === 'invalid' ? (
              <div className="mt-6 rounded-2xl bg-amber-50 border border-amber-200 p-5 text-amber-900">
                <div className="inline-flex items-center gap-2 font-bold"><AlertTriangle className="h-5 w-5" /> Link no longer valid</div>
                <p className="text-sm mt-1 text-amber-800">{tokenMsg}</p>
                <Button asChild className="mt-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white">
                  <Link href="/forgot-password">Request a new link</Link>
                </Button>
              </div>
            ) : state === 'done' ? (
              <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-emerald-900">
                <div className="inline-flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5" /> Password updated</div>
                <p className="text-sm mt-1 text-emerald-800">Redirecting you to sign in…</p>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block">
                  <div className="text-xs uppercase tracking-widest font-bold text-slate-500">New password</div>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="password" required autoFocus value={pw} onChange={(e) => setPw(e.target.value)}
                      autoComplete="new-password" minLength={8}
                      className="w-full h-12 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                </label>
                <label className="block">
                  <div className="text-xs uppercase tracking-widest font-bold text-slate-500">Confirm password</div>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)}
                      autoComplete="new-password" minLength={8}
                      className="w-full h-12 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                </label>
                {err && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800 inline-flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> {err}
                  </div>
                )}
                <Button type="submit" disabled={state === 'saving' || !token}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white font-bold">
                  {state === 'saving'
                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
                    : <>Update password <ArrowRight className="h-4 w-4 ml-2" /></>}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
