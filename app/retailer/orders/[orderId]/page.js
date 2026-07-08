'use client'

/**
 * Order confirmation / details page — /retailer/orders/[orderId]
 *
 * Loads the order by id via GET /api/orders/{id}. If it was just placed
 * (?just_placed=1) we show a celebratory hero at the top.
 */
import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  CheckCircle2, Package, Truck, Banknote, ChevronRight, ArrowLeft, MapPin,
  Phone, Mail, Loader2, AlertCircle, ShieldCheck, Sparkles, Download,
  Store, ThumbsUp, ThumbsDown, PackageCheck, XCircle, Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const STATUS_STYLES = {
  placed:            { label: 'Order placed',    tone: 'bg-blue-50 text-blue-700 border-blue-100' },
  confirmed:         { label: 'Confirmed',       tone: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  shipped:           { label: 'Shipped',         tone: 'bg-amber-50 text-amber-700 border-amber-100' },
  out_for_delivery:  { label: 'Out for delivery',tone: 'bg-violet-50 text-violet-700 border-violet-100' },
  delivered:         { label: 'Delivered',       tone: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  cancelled:         { label: 'Cancelled',       tone: 'bg-red-50 text-red-700 border-red-100' },
}

export default function OrderDetailsPage() {
  const params = useParams()
  const search = useSearchParams()
  const orderId = params?.orderId
  const justPlaced = search?.get('just_placed') === '1'

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { credentials: 'include' })
        const data = await res.json()
        if (!alive) return
        if (!res.ok || !data.ok) setError(data.error || 'Order not found.')
        else setOrder(data.order)
      } catch { if (alive) setError('Network error.') }
      finally { if (alive) setLoading(false) }
    })()
    return () => { alive = false }
  }, [orderId])

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="h-8 w-40 bg-slate-100 rounded animate-pulse" />
        <div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    )
  }
  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-red-50 grid place-items-center">
          <AlertCircle className="h-7 w-7 text-red-500" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">{error || 'Order not found'}</h1>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    )
  }

  const s = STATUS_STYLES[order.status] || STATUS_STYLES.placed
  const a = order.address
  const emailOk = order?.emailStatus?.customer === 'sent'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="text-xs text-slate-500 flex items-center gap-1">
        <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/retailer/orders" className="hover:text-slate-900">Orders</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-slate-900 font-medium">{order.orderNumber}</span>
      </div>

      {/* Success hero */}
      {justPlaced && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 22 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white p-6 md:p-10 shadow-2xl shadow-emerald-500/25"
        >
          <div className="absolute inset-0 opacity-30 pointer-events-none [background:radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.3),transparent_40%),radial-gradient(circle_at_85%_75%,rgba(255,255,255,0.2),transparent_45%)]" />
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-8 right-8 h-32 w-32 rounded-full bg-white/10 blur-3xl pointer-events-none"
          />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex items-start gap-4">
              <motion.div
                initial={{ scale: 0.4, rotate: -30, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 18 }}
                className="h-14 w-14 rounded-2xl bg-white/20 border border-white/30 grid place-items-center backdrop-blur shrink-0"
              >
                <CheckCircle2 className="h-8 w-8" />
              </motion.div>
              <div>
                <div className="text-[10px] uppercase tracking-widest opacity-90 font-bold">Order successfully taken</div>
                <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight leading-tight">
                  Thanks, {a.fullName.split(' ')[0]}!
                </h1>
                <p className="mt-1 text-sm md:text-base opacity-95 max-w-md">
                  Your order has been placed successfully. Confirmation sent to {a.email}.
                </p>
              </div>
            </div>
            <div className="text-left md:text-right">
              <div className="text-[10px] uppercase tracking-widest opacity-80 font-bold">Order Number</div>
              <div className="mt-0.5 font-mono font-bold text-xl">{order.orderNumber}</div>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 border border-white/30 px-3 py-1 text-xs backdrop-blur">
                <Banknote className="h-3.5 w-3.5" />
                <span>Pay <strong>{currency(order.totals.total)}</strong> on delivery</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* ─────────── Order Tracking (prominent, always visible) ─────────── */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <Truck className="h-5 w-5 text-emerald-600" /> Order Tracking
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Follow your order from placement to your doorstep.</p>
            </div>
            <span className={cn('inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider', s.tone)}>
              <span className="h-2 w-2 rounded-full bg-current mr-2 animate-pulse" /> {s.label}
            </span>
          </div>

          <Timeline current={order.status} />

          <div className="mt-6 rounded-xl bg-slate-50/60 border border-slate-100 p-4 text-sm text-slate-700">
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">Estimated delivery</div>
            <div className="font-semibold text-slate-900">{estimatedDeliveryLabel(order.createdAt)}</div>
            <div className="mt-0.5 text-xs text-slate-500">You&apos;ll receive SMS + email updates at each step.</div>
          </div>
        </CardContent>
      </Card>

      {/* Manufacturer statuses (per-supplier sub-orders) */}
      {Array.isArray(order.sellerOrders) && order.sellerOrders.length > 0 && (
        <ManufacturerStatuses subOrders={order.sellerOrders} />
      )}

      {/* Status + Summary */}
      <div className="grid lg:grid-cols-[1fr,340px] gap-6">
        <Card className="rounded-2xl border-slate-200">
          <CardContent className="p-6 md:p-7">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="text-xs text-slate-500 font-mono">{order.orderNumber}</div>
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-slate-900">Order Details</h2>
                  <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', s.tone)}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current mr-1.5" /> {s.label}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Placed on {new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Payment</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                  <Banknote className="h-4 w-4 text-emerald-600" /> Cash on Delivery
                </div>
                <div className="text-[10px] text-amber-700 font-semibold">{order.paymentStatus === 'pending' ? 'Payment due on delivery' : order.paymentStatus}</div>
              </div>
            </div>

            {/* Items */}
            <div className="mt-5 divide-y divide-slate-100">
              {order.items.map((it, i) => (
                <div key={i} className="py-3 flex items-center gap-4">
                  <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    {it.image && <Image src={it.image} alt={it.name} fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-mono text-slate-500">{it.sku}</div>
                    <Link href={`/retailer/products/${it.slug || it.sku}`}
                      className="block font-semibold text-slate-900 hover:text-blue-700 truncate">
                      {it.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {it.color && `${it.color} · `}{it.size} · Qty {it.quantity}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-500">{currency(it.mrp)} × {it.quantity}</div>
                    <div className="font-bold text-slate-900">{currency(it.mrp * it.quantity)}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery address */}
            <div className="mt-6 rounded-xl bg-slate-50/60 border border-slate-100 p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold flex items-center gap-1 mb-2">
                <MapPin className="h-3 w-3" /> Delivering to
              </div>
              <div className="text-sm font-semibold text-slate-900">{a.fullName}</div>
              <div className="mt-0.5 text-sm text-slate-700 leading-relaxed">
                {a.address}{a.landmark ? `, near ${a.landmark}` : ''}<br />
                {a.city}, {a.state} — {a.pincode}
              </div>
              <div className="mt-2 text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> +91 {a.mobile}</span>
                <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {a.email}</span>
              </div>
              {a.notes && <div className="mt-2 text-xs text-slate-700 italic">&ldquo;{a.notes}&rdquo;</div>}
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <div>
          <Card className="rounded-2xl border-slate-200 sticky top-[92px]">
            <CardContent className="p-6">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3">Order Summary</div>
              <SummaryRow label={`Subtotal (${order.totals.totalCount} pairs)`} value={currency(order.totals.subtotal)} />
              <SummaryRow label="GST (18%)" value={currency(order.totals.gst)} />
              <SummaryRow label="Platform Fee" value={currency(order.totals.platformFee || 0)} />
              <SummaryRow label="Handling Fee" value={currency(order.totals.handlingFee || 0)} />
              <SummaryRow label="Shipping"  value="FREE" free />
              <div className="my-3 h-px bg-slate-100" />
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-slate-900">Total (COD)</span>
                <span className="text-2xl font-bold text-slate-900">{currency(order.totals.total)}</span>
              </div>

              <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-800 inline-flex items-start gap-2">
                <Banknote className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Keep <strong>{currency(order.totals.total)}</strong> ready in cash when the courier arrives.</span>
              </div>

              {emailOk ? (
                <div className="mt-3 text-xs text-slate-600 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Confirmation emailed to {a.email}
                </div>
              ) : (
                <div className="mt-3 text-xs text-slate-500 inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> Confirmation email queued
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2">
                <a
                  href={`/api/orders/${order.id}/invoice`}
                  download
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-900 text-white px-4 h-11 text-sm font-semibold hover:bg-slate-800 transition"
                >
                  <Download className="h-4 w-4" /> Download Invoice (PDF)
                </a>
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/retailer/orders"><ArrowLeft className="h-4 w-4 mr-1" /> All Orders</Link>
                </Button>
                <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700">
                  <Link href="/retailer/explore"><Sparkles className="h-4 w-4 mr-1" /> Keep shopping</Link>
                </Button>
              </div>

              <div className="mt-4 flex flex-col gap-1 text-[11px] text-slate-500">
                <div className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Secure order · GST invoice</div>
                <div className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Expected dispatch in 3-7 days</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ---------------- helpers ---------------- */

function estimatedDeliveryLabel(createdAtIso) {
  try {
    const start = new Date(createdAtIso)
    const min = new Date(start.getTime() + 3 * 24 * 3600 * 1000)
    const max = new Date(start.getTime() + 7 * 24 * 3600 * 1000)
    const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    return `${fmt(min)} – ${fmt(max)}`
  } catch { return '3-7 business days' }
}

function Timeline({ current }) {
  const steps = [
    { key: 'placed',           label: 'Order Placed',     icon: CheckCircle2 },
    { key: 'shipped',          label: 'Shipped',          icon: Package },
    { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
    { key: 'delivered',        label: 'Delivered',        icon: CheckCircle2 },
  ]
  // Map order status -> index in steps (confirmed is treated same as placed for the UI)
  const map = { placed: 0, confirmed: 0, shipped: 1, out_for_delivery: 2, delivered: 3 }
  const idx = map[current] ?? 0
  return (
    <div className="flex items-start">
      {steps.map((s, i) => {
        const done = i <= idx
        const isCurrent = i === idx && current !== 'delivered'
        const Icon = s.icon
        return (
          <div key={s.key} className="flex-1 flex items-start">
            <div className="flex flex-col items-center min-w-0 px-1">
              <div className={cn(
                'h-11 w-11 rounded-full grid place-items-center border-2 transition-all shrink-0',
                done ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/30' : 'bg-white border-slate-200 text-slate-400',
                isCurrent && 'ring-4 ring-emerald-100 animate-pulse'
              )}>
                <Icon className="h-5 w-5" />
              </div>
              <div className={cn(
                'mt-2 text-[10px] font-bold uppercase tracking-wider text-center leading-tight',
                done ? 'text-emerald-700' : 'text-slate-400'
              )}>
                {s.label}
              </div>
              {i === idx && current !== 'delivered' && (
                <div className="mt-0.5 text-[10px] text-slate-500">Current</div>
              )}
            </div>
            {i < steps.length - 1 && (
              <div className={cn('flex-1 h-1 mt-5 rounded-full', i < idx ? 'bg-emerald-500' : 'bg-slate-200')} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function SummaryRow({ label, value, sub, free }) {
  return (
    <div className="flex items-baseline justify-between py-1.5">
      <span className={cn('text-sm', sub ? 'text-slate-400' : 'text-slate-600')}>{label}</span>
      <span className={cn('font-semibold',
        free ? 'text-emerald-600' : sub ? 'text-slate-400 text-xs' : 'text-slate-900'
      )}>{value}</span>
    </div>
  )
}

/* ---------------- Manufacturer status subcomponent ---------------- */

const SUB_STATUS = {
  placed:             { label: 'Placed',              tone: 'bg-blue-50 text-blue-700 border-blue-100',       icon: Clock },
  accepted:           { label: 'Accepted',            tone: 'bg-indigo-50 text-indigo-700 border-indigo-100', icon: ThumbsUp },
  ready_for_dispatch: { label: 'Ready for Dispatch',  tone: 'bg-amber-50 text-amber-700 border-amber-100',    icon: PackageCheck },
  dispatched:         { label: 'Dispatched',          tone: 'bg-violet-50 text-violet-700 border-violet-100', icon: Truck },
  delivered:          { label: 'Delivered',           tone: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle2 },
  rejected:           { label: 'Rejected',            tone: 'bg-red-50 text-red-700 border-red-100',          icon: XCircle },
}

function ManufacturerStatuses({ subOrders }) {
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <Store className="h-5 w-5 text-blue-600" /> Manufacturer Status
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {subOrders.length} manufacturer{subOrders.length > 1 ? 's' : ''} in this order — each ships independently.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {subOrders.map((so) => {
            const s = SUB_STATUS[so.status] || SUB_STATUS.placed
            const Icon = s.icon
            return (
              <div key={so.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] bg-slate-100 text-slate-900 rounded-md px-2 py-0.5 border border-slate-200">
                        {so.manufacturerCode}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">{so.manufacturerName || 'Manufacturer'}</span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-slate-500">{so.sellerOrderNumber}</div>
                  </div>
                  <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider', s.tone)}>
                    <Icon className="h-3 w-3" /> {s.label}
                  </span>
                </div>

                {/* Sub-order compact items */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(so.items || []).map((it, i) => (
                    <div key={i} className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg pl-1 pr-2.5 py-1">
                      <div className="relative h-7 w-7 rounded-md overflow-hidden bg-white shrink-0">
                        {it.image
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={it.image} alt="" className="h-full w-full object-cover" />
                          : <Package className="h-3.5 w-3.5 text-slate-400 m-1.5" />}
                      </div>
                      <div className="text-xs">
                        <span className="font-semibold text-slate-900 truncate max-w-[180px] inline-block align-middle">{it.name}</span>
                        <span className="ml-1 text-slate-500">· Qty {it.quantity}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-baseline justify-between text-xs">
                  <div className="text-slate-500">{so.itemCount} pairs</div>
                  <div className="font-bold text-slate-900">{currency(so.subtotal)}</div>
                </div>

                {so.status === 'rejected' && so.rejectionReason && (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-800">
                    <span className="font-semibold">Rejected:</span> {so.rejectionReason}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
