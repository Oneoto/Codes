'use client'

/**
 * Retailer — Create Bargain page (/retailer/bargain)
 *
 * Retailer submits a bargain offer for a specific SKU. On submit the request
 * hits POST /api/bargains which persists the offer and triggers an email
 * notification to the internal ops team (devottam@oneoto.in / @procur.in).
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Handshake, ArrowRight, CheckCircle2, AlertCircle, ChevronRight, Info,
  Package, IndianRupee, TrendingDown, Send, RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const EMPTY = { sku: '', productName: '', listedPrice: '', offerPrice: '', quantity: '', notes: '' }

function currency(n) {
  const v = Number(n)
  if (!Number.isFinite(v) || v <= 0) return '—'
  return '₹' + v.toLocaleString('en-IN')
}

export default function CreateBargainPage() {
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null) // { bargainNumber, emailStatus }

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })) }

  const derived = useMemo(() => {
    const listed = Number(form.listedPrice) || 0
    const offer  = Number(form.offerPrice)  || 0
    const qty    = Number(form.quantity)    || 0
    const discount = listed > 0 && offer > 0 && listed >= offer
      ? Math.round(((listed - offer) / listed) * 100) : 0
    const orderValue = offer * qty
    const listedValue = listed * qty
    const savings = Math.max(0, listedValue - orderValue)
    return { discount, orderValue, listedValue, savings }
  }, [form])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/bargains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          sku: form.sku,
          productName: form.productName || undefined,
          listedPrice: Number(form.listedPrice),
          offerPrice: Number(form.offerPrice),
          quantity: Number(form.quantity),
          notes: form.notes || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Failed to submit bargain. Please try again.')
      } else {
        setSuccess({
          bargainNumber: data.bargain.bargainNumber,
          emailStatus: data.bargain.emailStatus,
        })
      }
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setForm(EMPTY)
    setSuccess(null)
    setError('')
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Create Bargain</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <span className="grid place-items-center h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
            <Handshake className="h-5 w-5" />
          </span>
          Create Bargain
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-2xl">
          Negotiate wholesale pricing directly with our procurement team. Submit your target price and we&apos;ll
          get back to you within 24 hours with the best possible deal.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {success ? (
          <SuccessCard key="success" data={success} onReset={reset} />
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="grid lg:grid-cols-[1fr,320px] gap-6">
              {/* Form */}
              <Card className="rounded-2xl border-slate-200">
                <CardContent className="p-6 md:p-8">
                  <form onSubmit={submit} className="space-y-5">
                    {error && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <div>{error}</div>
                      </div>
                    )}

                    <Field label="SKU Number" hint="Product code from our platform (e.g. SKU-01000)" required>
                      <input
                        value={form.sku}
                        onChange={(e) => set('sku', e.target.value.toUpperCase())}
                        placeholder="SKU-01000"
                        required
                        className="bargain-input font-mono"
                      />
                    </Field>

                    <Field label="Product Name" hint="Optional — helps our team find the product faster">
                      <input
                        value={form.productName}
                        onChange={(e) => set('productName', e.target.value)}
                        placeholder="e.g. Sports Runner Pro"
                        className="bargain-input"
                      />
                    </Field>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <Field label="Platform Listed Price" hint="Price shown on our platform (₹ per pair)" required>
                        <div className="bargain-input-wrap">
                          <IndianRupee className="bargain-input-icon" />
                          <input
                            value={form.listedPrice}
                            onChange={(e) => set('listedPrice', e.target.value)}
                            type="number" min="1" step="1" required
                            placeholder="599"
                            className="bargain-input pl-9"
                          />
                        </div>
                      </Field>

                      <Field label="Your Offer Price" hint="What you want to pay (₹ per pair)" required>
                        <div className="bargain-input-wrap">
                          <IndianRupee className="bargain-input-icon" />
                          <input
                            value={form.offerPrice}
                            onChange={(e) => set('offerPrice', e.target.value)}
                            type="number" min="1" step="1" required
                            placeholder="380"
                            className="bargain-input pl-9"
                          />
                        </div>
                      </Field>
                    </div>

                    <Field label="Quantity" hint="How many pairs will you purchase?" required>
                      <div className="bargain-input-wrap">
                        <Package className="bargain-input-icon" />
                        <input
                          value={form.quantity}
                          onChange={(e) => set('quantity', e.target.value)}
                          type="number" min="1" step="1" required
                          placeholder="250"
                          className="bargain-input pl-9"
                        />
                      </div>
                    </Field>

                    <Field label="Notes (optional)" hint="Anything else the team should know?">
                      <textarea
                        value={form.notes}
                        onChange={(e) => set('notes', e.target.value)}
                        rows={3}
                        placeholder="e.g. Yearly contract, color preferences, delivery timeline…"
                        className="bargain-input min-h-[88px]"
                      />
                    </Field>

                    <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between pt-2">
                      <div className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5" />
                        A notification will be sent to our procurement team.
                      </div>
                      <Button type="submit" size="lg" disabled={submitting}
                        className="rounded-xl h-12 px-6 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold shadow-lg shadow-orange-500/25 disabled:opacity-70">
                        {submitting ? (
                          <><span className="h-4 w-4 mr-2 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Sending…</>
                        ) : (
                          <>Submit Bargain <Send className="h-4 w-4 ml-2" /></>
                        )}
                      </Button>
                    </div>

                    <style dangerouslySetInnerHTML={{ __html: `
                      .bargain-input {
                        width: 100%; height: 44px; padding: 0 14px;
                        border-radius: 12px; border: 1px solid #e2e8f0;
                        background: #fff; color: #0f172a;
                        font-size: 14px; outline: none;
                        transition: border-color .15s, box-shadow .15s;
                      }
                      textarea.bargain-input { padding: 10px 14px; height: auto; }
                      .bargain-input:focus { border-color: #f59e0b; box-shadow: 0 0 0 4px rgb(254 243 199); }
                      .bargain-input-wrap { position: relative; }
                      .bargain-input-icon {
                        position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
                        height: 16px; width: 16px; color: #94a3b8; pointer-events: none;
                      }
                    `}} />
                  </form>
                </CardContent>
              </Card>

              {/* Live summary */}
              <div className="space-y-4">
                <Card className="rounded-2xl border-slate-200 sticky top-[92px]">
                  <CardContent className="p-6">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3">Deal Summary</div>

                    <Row label="Listed price" value={currency(form.listedPrice)} sub="per pair" />
                    <Row label="Your offer"   value={currency(form.offerPrice)}  sub="per pair" tone="amber" />
                    <Row label="Quantity"     value={form.quantity ? `${Number(form.quantity).toLocaleString('en-IN')} pairs` : '—'} />

                    <div className="my-4 h-px bg-slate-100" />

                    <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 p-4">
                      <div className="flex items-center justify-between">
                        <div className="text-[11px] uppercase tracking-widest text-amber-700 font-bold">Discount ask</div>
                        <span className="text-lg font-bold text-amber-800 inline-flex items-center gap-1">
                          <TrendingDown className="h-4 w-4" /> {derived.discount}%
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between">
                        <span className="text-xs text-slate-600">Order value</span>
                        <span className="font-bold text-slate-900 text-lg">{currency(derived.orderValue)}</span>
                      </div>
                      {derived.savings > 0 && (
                        <div className="mt-1 flex items-baseline justify-between text-xs">
                          <span className="text-slate-600">Potential savings</span>
                          <span className="font-semibold text-emerald-700">{currency(derived.savings)}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 rounded-xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-800 leading-relaxed">
                      <div className="font-semibold mb-0.5">How it works</div>
                      Our procurement team reviews your bargain and gets in touch with a counter-offer within 24 hours.
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- helpers ---------------- */

function Field({ label, hint, required, children }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-semibold text-slate-800">
          {label} {required && <span className="text-red-500">*</span>}
        </span>
      </div>
      {children}
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </label>
  )
}

function Row({ label, value, sub, tone }) {
  return (
    <div className="flex items-baseline justify-between py-2">
      <div>
        <div className="text-sm text-slate-600">{label}</div>
        {sub && <div className="text-[10px] text-slate-400 uppercase tracking-wider">{sub}</div>}
      </div>
      <div className={cn('font-bold', tone === 'amber' ? 'text-amber-700' : 'text-slate-900')}>{value}</div>
    </div>
  )
}

function SuccessCard({ data, onReset }) {
  const emailWarning = data.emailStatus !== 'sent'
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
    >
      <Card className="rounded-2xl border-emerald-200 bg-gradient-to-br from-white to-emerald-50/40">
        <CardContent className="p-8 md:p-10 text-center">
          <motion.div
            initial={{ scale: 0.5, opacity: 0, rotate: -30 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 240, damping: 18 }}
            className="mx-auto h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-lg shadow-emerald-500/30"
          >
            <CheckCircle2 className="h-8 w-8 text-white" />
          </motion.div>
          <h2 className="mt-5 text-2xl font-bold text-slate-900">Bargain submitted!</h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Our procurement team will review your offer and get back to you within 24 hours.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 shadow-sm px-4 py-2 text-xs">
            <span className="text-slate-500 font-semibold uppercase tracking-widest">Reference</span>
            <span className="font-mono font-bold text-blue-700">{data.bargainNumber}</span>
          </div>
          {emailWarning && (
            <div className="mt-4 mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 text-left">
              <div className="font-semibold mb-0.5 inline-flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" /> Note</div>
              Your bargain has been recorded successfully. Team notification email is queued and will be sent shortly.
            </div>
          )}
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <Button onClick={onReset} variant="outline" className="rounded-xl">
              <RotateCcw className="h-4 w-4 mr-2" /> Submit another bargain
            </Button>
            <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700">
              <Link href="/retailer/dashboard">Back to Dashboard <ArrowRight className="h-4 w-4 ml-2" /></Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
