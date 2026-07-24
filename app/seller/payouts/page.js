'use client'

/**
 * Manufacturer — Payouts page
 * ---------------------------
 * Shows lifetime earnings, this-Friday payout preview, and the past payout
 * cycles. Reminds the manufacturer to fill in bank details if missing.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Wallet, CalendarClock, TrendingUp, Banknote, ArrowRight, Loader2, XCircle,
  CheckCircle2, Clock, AlertCircle, Info, ChevronRight, Landmark, Sparkles, Receipt,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const dateLabel = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

const PAYOUT_STATUS = {
  pending:    { label: 'Pending',     tone: 'bg-slate-100 text-slate-700 border-slate-200', icon: Clock },
  processing: { label: 'Processing',  tone: 'bg-amber-50 text-amber-700 border-amber-100',  icon: Loader2 },
  paid:       { label: 'Paid',        tone: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle2 },
  on_hold:    { label: 'On Hold',     tone: 'bg-red-50 text-red-700 border-red-100',         icon: AlertCircle },
}

export default function SellerPayoutsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    fetch('/api/seller/payouts', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => { if (!mounted) return; if (!d.ok) throw new Error(d.error || 'Failed'); setData(d) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  const bankOk = useMemo(() => {
    const b = data?.bankDetails
    return !!(b && (b.upi || (b.accountNumber && b.ifsc)))
  }, [data])

  if (loading) return <PayoutsSkeleton />
  if (error) return (
    <Card className="rounded-2xl border-red-200 bg-red-50">
      <CardContent className="p-8 text-center">
        <XCircle className="h-8 w-8 text-red-500 mx-auto" />
        <div className="mt-2 font-semibold text-red-800">{error}</div>
      </CardContent>
    </Card>
  )
  // Defensive — the API might have returned an unexpected shape or the
  // component was unmounted before the fetch resolved. Fall back to the
  // skeleton so we never destructure `null`.
  if (!data) return <PayoutsSkeleton />

  const { preview, stats, history } = data
  const totals = preview?.totals || {}

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Payouts</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <Wallet className="h-6 w-6 text-emerald-600" /> Payouts &amp; Earnings
        </h1>
        <p className="mt-1 text-sm text-slate-500">Weekly payouts every Friday — after {preview?.commissionPct || 10}% platform commission on delivered orders.</p>
      </div>

      {/* Bank details banner */}
      {!bankOk && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 md:p-5 flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 grid place-items-center shrink-0">
            <Landmark className="h-5 w-5 text-amber-700" />
          </div>
          <div className="flex-1">
            <div className="font-bold text-amber-900">Add your bank details to receive payouts</div>
            <p className="mt-0.5 text-sm text-amber-800">Weekly payouts are put <span className="font-semibold">on hold</span> until we have your account &amp; IFSC (or a UPI ID). Add these once in Settings.</p>
          </div>
          <Button asChild className="rounded-xl bg-amber-600 hover:bg-amber-700 h-10 shrink-0">
            <Link href="/seller/settings">Add now <ArrowRight className="h-4 w-4 ml-1.5" /></Link>
          </Button>
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label="Lifetime Earnings" value={currency(stats?.lifetime || 0)} icon={TrendingUp} color="from-emerald-500 to-teal-600" />
        <Kpi label="Total Paid Out"    value={currency(stats?.paid || 0)}     icon={CheckCircle2} color="from-blue-500 to-indigo-600" />
        <Kpi label="Pending Payout"    value={currency(stats?.pending || 0)}  icon={Clock}        color="from-amber-500 to-orange-500" />
        <Kpi label="Items Sold"        value={String(stats?.itemsSold || 0)}  icon={Sparkles}     color="from-violet-500 to-purple-600" />
      </div>

      {/* Current cycle preview */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="rounded-2xl border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white shadow-sm overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white border border-emerald-200 px-2.5 py-1 text-[10px] uppercase tracking-widest text-emerald-800 font-bold">
                  <CalendarClock className="h-3 w-3" /> Next Payout
                </div>
                <div className="mt-2 text-3xl md:text-4xl font-bold text-slate-900">
                  {currency(totals.netPayout || 0)}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  Scheduled for <span className="font-semibold text-slate-900">{dateLabel(preview?.payoutDate)}</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-500 text-xs">Cycle: {dateLabel(preview?.cycleStart)} — {dateLabel(preview?.cycleEnd)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">This Cycle</div>
                <div className="mt-1 text-sm text-slate-700">
                  {preview?.eligibleOrders?.length || 0} delivered order{(preview?.eligibleOrders?.length || 0) === 1 ? '' : 's'}
                  <span className="mx-1 text-slate-300">·</span>
                  {totals.itemCount || 0} pairs
                </div>
              </div>
            </div>

            {/* Breakdown */}
            <div className="mt-6 grid md:grid-cols-3 gap-3">
              <BreakdownTile label="Retailer Revenue" value={currency(totals.retailerRevenue || 0)}
                tone="bg-white border-slate-200"
                sub={`What buyers paid on your ${totals.itemCount || 0} pairs.`} />
              <BreakdownTile label={`Platform Commission (${preview?.commissionPct || 10}%)`}
                value={'−' + currency(totals.commission || 0)}
                tone="bg-white border-slate-200"
                textTone="text-red-600"
                sub="Applied on your listed price." />
              <BreakdownTile label="You Receive" value={currency(totals.netPayout || 0)}
                tone="bg-emerald-600 text-white border-emerald-700"
                textTone="text-white"
                sub={`Payout on ${dateLabel(preview?.payoutDate)} · every Friday`} subTone="text-emerald-100" />
            </div>

            {/* Eligible orders */}
            {preview?.eligibleOrders?.length > 0 ? (
              <div className="mt-6 rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden bg-white">
                <div className="px-4 py-2.5 bg-slate-50 flex items-center justify-between">
                  <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Orders included</div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Payout</div>
                </div>
                {preview.eligibleOrders.map((o) => (
                  <div key={o.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-slate-900">{o.sellerOrderNumber}</div>
                      <div className="text-[11px] text-slate-500">
                        {o.retailerCode} · {o.itemCount} pairs · delivered {dateLabel(o.updatedAt)}
                      </div>
                    </div>
                    <div className="font-bold text-emerald-700">{currency(o.subtotal)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
                <Info className="h-6 w-6 text-slate-300 mx-auto" />
                <div className="mt-2 text-sm text-slate-600">
                  No delivered orders in this cycle yet — get orders delivered before <span className="font-semibold text-slate-900">{dateLabel(preview?.cycleEnd)}</span> to include them in this Friday&apos;s payout.
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* History */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <Receipt className="h-5 w-5 text-slate-700" /> Payout History
            </h2>
            <div className="text-xs text-slate-500">{history?.length || 0} cycle{(history?.length || 0) === 1 ? '' : 's'}</div>
          </div>
          {(!history || history.length === 0) ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
              <Wallet className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="mt-2 text-sm text-slate-600">No payouts yet. Your first Friday cycle will appear here after admin runs the payout batch.</div>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2">Payout #</th>
                    <th className="text-left py-2">Cycle</th>
                    <th className="text-left py-2">Payout Date</th>
                    <th className="text-right py-2">Orders</th>
                    <th className="text-right py-2">Amount</th>
                    <th className="text-right py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((p) => {
                    const s = PAYOUT_STATUS[p.status] || PAYOUT_STATUS.pending
                    const Icon = s.icon
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-3 font-mono text-xs text-slate-900">{p.payoutNumber}</td>
                        <td className="py-3 text-slate-600 text-xs">{dateLabel(p.cycleStart)} → {dateLabel(p.cycleEnd)}</td>
                        <td className="py-3 text-slate-900 text-xs font-medium">{dateLabel(p.payoutDate)}</td>
                        <td className="py-3 text-right text-slate-700">{p.orderCount}</td>
                        <td className="py-3 text-right font-bold text-slate-900">{currency(p.netPayable)}</td>
                        <td className="py-3 text-right">
                          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', s.tone)}>
                            <Icon className={cn('h-3 w-3', p.status === 'processing' && 'animate-spin')} /> {s.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Explainer */}
      <Card className="rounded-2xl border-slate-200 bg-slate-50/50">
        <CardContent className="p-5 md:p-6">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 grid place-items-center shrink-0">
              <Info className="h-5 w-5 text-slate-500" />
            </div>
            <div className="text-sm text-slate-700">
              <div className="font-semibold text-slate-900">How payouts work</div>
              <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-slate-600">
                <li>You list a product at ₹X. Retailer sees ₹{'{'}X + {preview?.markupPct || 20}%{'}'} on the marketplace.</li>
                <li>Once an order is marked <span className="font-semibold">Delivered</span>, {preview?.commissionPct || 10}% platform commission is deducted from your listed price.</li>
                <li>Every <span className="font-semibold">Friday</span>, all delivered-in-week payouts are bundled into one bank transfer / UPI to the details in your Settings.</li>
                <li>Bank details are mandatory — payouts stay on hold until we have them.</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------------- helpers ---------------- */

function Kpi({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className="font-bold text-slate-900 truncate text-lg">{value}</div>
      </div>
    </div>
  )
}

function BreakdownTile({ label, value, tone, textTone, sub, subTone }) {
  return (
    <div className={cn('rounded-xl border p-4', tone)}>
      <div className={cn('text-[10px] uppercase tracking-widest font-bold', textTone === 'text-white' ? 'text-emerald-100' : 'text-slate-500')}>{label}</div>
      <div className={cn('mt-1 font-bold text-2xl', textTone || 'text-slate-900')}>{value}</div>
      {sub && <div className={cn('mt-1 text-[11px]', subTone || (textTone === 'text-white' ? 'text-emerald-100' : 'text-slate-500'))}>{sub}</div>}
    </div>
  )
}

function PayoutsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-64 bg-slate-100 rounded-md animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />)}
      </div>
      <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      <div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />
    </div>
  )
}
