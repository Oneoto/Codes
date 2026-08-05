'use client'

/**
 * Retailer Cart page — /retailer/cart
 *
 * Shows all localStorage-backed cart lines with editable quantity, MRP,
 * subtotal, GST (18%) and grand total. "Proceed to Payment" is a placeholder
 * until a payment gateway is wired up.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShoppingCart, Trash2, Minus, Plus, ChevronRight, ArrowRight, ShieldCheck,
  Sparkles, Package, ArrowLeft, Info, AlertTriangle, Ban, RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useCart, FIXED_MOQ } from '@/hooks/use-cart'

function currency(n) { return '₹' + Number(n || 0).toLocaleString('en-IN') }

export default function CartPage() {
  const { items, updateQuantity, updateItem, removeItem, subtotal, gst, platformFee, handlingFee, total, totalCount, hydrated, clear } = useCart()
  const router = useRouter()

  // Cart-drift check — POST our lines to /api/products/verify-cart and
  // decorate each with the current mrp / carton size / issues[].
  const [verify, setVerify] = useState({ loading: false, byKey: {} })
  useEffect(() => {
    if (!hydrated || items.length === 0) return
    let cancelled = false
    ;(async () => {
      setVerify((v) => ({ ...v, loading: true }))
      try {
        const r = await fetch('/api/products/verify-cart', {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((it) => ({
              sku: it.sku, mrp: it.mrp, quantity: it.quantity,
              pairsPerCarton: it.pairsPerCarton || null,
            })),
          }),
        })
        const d = await r.json()
        if (!cancelled && d.ok) {
          const map = {}
          for (const row of (d.items || [])) map[row.sku] = row
          setVerify({ loading: false, byKey: map })
        }
      } catch {
        if (!cancelled) setVerify((v) => ({ ...v, loading: false }))
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, items.length, items.map((i) => i.sku + ':' + i.quantity + ':' + i.mrp).join('|')])

  const linesWithIssues = items.filter((it) => (verify.byKey[it.sku]?.issues || []).length > 0)

  function proceedToCheckout() {
    router.push('/retailer/checkout')
  }

  if (!hydrated) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="h-8 w-40 rounded bg-slate-100 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Cart</span>
        </div>
        <div className="mt-1 flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <ShoppingCart className="h-6 w-6 text-blue-600" /> Your Cart
            {totalCount > 0 && <span className="text-slate-400 font-medium text-lg">({totalCount} pairs)</span>}
          </h1>
          {items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clear} className="text-red-600 hover:text-red-700 hover:bg-red-50">
              <Trash2 className="h-4 w-4 mr-1" /> Clear cart
            </Button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="grid lg:grid-cols-[1fr,360px] gap-6">
          {/* Items */}
          <div className="space-y-3">
            {/* Cart-drift banner — only shows when at least one line has a
                real issue (price change, carton mismatch, unavailability). */}
            {linesWithIssues.length > 0 && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-amber-100 grid place-items-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-amber-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-amber-900 text-sm">
                    {linesWithIssues.length} item{linesWithIssues.length === 1 ? '' : 's'} in your cart {linesWithIssues.length === 1 ? 'was' : 'were'} updated by the seller
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                    Prices, carton sizes or stock may have changed since you added {linesWithIssues.length === 1 ? 'it' : 'them'}. Please review the highlighted rows below and tap <b>Fix</b> to align your order with the current catalog before checking out.
                  </p>
                </div>
              </motion.div>
            )}
            <AnimatePresence initial={false}>
              {items.map((it) => (
                <motion.div
                  key={it.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, transition: { duration: 0.15 } }}
                >
                  <CartLine
                    item={it}
                    onQty={(q) => updateQuantity(it.id, q)}
                    onRemove={() => removeItem(it.id)}
                    verify={verify.byKey[it.sku]}
                    onFix={() => {
                      const v = verify.byKey[it.sku]
                      if (!v) return
                      updateItem(it.id, {
                        quantity: v.suggested.quantity,
                        pairsPerCarton: v.current.pairsPerCarton,
                        sizeBreakdown: Object.keys(v.suggested.sizeBreakdown || {}).length
                          ? v.suggested.sizeBreakdown : it.sizeBreakdown,
                        mrp: v.current.mrp,
                      })
                    }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="pt-2">
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/retailer/explore"><ArrowLeft className="h-4 w-4 mr-2" /> Continue Shopping</Link>
              </Button>
            </div>
          </div>

          {/* Summary */}
          <div>
            <Card className="rounded-2xl border-slate-200 sticky top-[92px]">
              <CardContent className="p-6">
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3">Order Summary</div>
                <SummaryRow label={`Subtotal (${totalCount} pairs)`} value={currency(subtotal)} />
                <SummaryRow label="GST (18%)" value={currency(gst)} />
                <SummaryRow label="Platform Fee" value={currency(platformFee)} />
                <SummaryRow label="Handling Fee" value={currency(handlingFee)} />
                <SummaryRow label="Shipping" value="FREE" free />
                <div className="my-4 h-px bg-slate-100" />
                <div className="flex items-baseline justify-between">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-bold text-slate-900">{currency(total)}</span>
                </div>
                <Button
                  onClick={proceedToCheckout}
                  size="lg"
                  disabled={items.some((it) => {
                    const iss = verify.byKey[it.sku]?.issues || []
                    return iss.includes('unavailable') || iss.includes('not_found')
                  })}
                  className="w-full mt-5 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed disabled:shadow-none text-white font-semibold shadow-lg shadow-blue-500/25"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" /> Secure checkout · GST invoice · COD available
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Cart line ---------------- */
function CartLine({ item, onQty, onRemove, verify, onFix }) {
  const canDec = item.quantity > FIXED_MOQ
  const total = (verify?.current?.mrp ?? item.mrp) * item.quantity
  const issues = verify?.issues || []
  const hasFixable = verify?.suggested && (issues.includes('moq_mismatch') || issues.includes('carton_changed') || issues.includes('price_changed'))
  return (
    <Card className={cn(
      'rounded-2xl border-slate-200',
      issues.length > 0 && !issues.includes('unavailable') && !issues.includes('not_found') && 'border-amber-300 ring-1 ring-amber-100',
      (issues.includes('unavailable') || issues.includes('not_found')) && 'border-red-300 ring-1 ring-red-100 bg-red-50/30',
    )}>
      <CardContent className="p-4 md:p-5">
        <div className="flex gap-4">
          <Link href={`/retailer/products/${item.slug || item.sku}`}
            className="relative h-24 w-24 md:h-28 md:w-28 rounded-xl overflow-hidden bg-slate-50 shrink-0 group">
            {item.image && <Image src={item.image} alt={item.name} fill sizes="112px" className="object-cover group-hover:scale-105 transition-transform" />}
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-bold text-slate-500 tracking-wider">{item.sku}</div>
                <Link href={`/retailer/products/${item.slug || item.sku}`} className="mt-0.5 block font-semibold text-slate-900 hover:text-blue-700 truncate">
                  {item.name}
                </Link>
                {/* Drift badges — item was updated by the seller after it
                    was added to the cart. */}
                {issues.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {issues.includes('unavailable') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                        <Ban className="h-3 w-3" /> Out of stock
                      </span>
                    )}
                    {issues.includes('price_changed') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        <AlertTriangle className="h-3 w-3" />
                        Price updated: {currency(verify?.current?.mrp)} <span className="line-through opacity-60 ml-0.5">{currency(item.mrp)}</span>
                      </span>
                    )}
                    {issues.includes('carton_changed') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
                        <AlertTriangle className="h-3 w-3" />
                        Carton size changed to {verify?.current?.pairsPerCarton} pairs
                      </span>
                    )}
                    {issues.includes('moq_mismatch') && !issues.includes('carton_changed') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        <AlertTriangle className="h-3 w-3" />
                        Below carton minimum ({verify?.current?.pairsPerCarton} pairs)
                      </span>
                    )}
                    {issues.includes('not_found') && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        <Ban className="h-3 w-3" /> Product removed
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-1 text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                  {item.color && <span>Color: <strong className="text-slate-700">{item.color}</strong></span>}
                  {!item.sizeBreakdown && item.size && <span>· Size: <strong className="text-slate-700">{item.size}</strong></span>}
                  {item.leadTime && <span className="text-slate-400">· Lead: {item.leadTime}</span>}
                  {item.pairsPerCarton && (
                    <span className="text-slate-400">· 1 carton = {item.pairsPerCarton} pairs</span>
                  )}
                </div>
                {/* Per-size breakdown chips (new carton-based flow). */}
                {item.sizeBreakdown && Object.keys(item.sizeBreakdown).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(item.sizeBreakdown).map(([s, n]) => (
                      <span key={s}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                        {s} <span className="opacity-70">×</span> {n}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={onRemove}
                aria-label="Remove item"
                className="shrink-0 h-8 w-8 grid place-items-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex items-end justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-stretch rounded-lg border-2 border-slate-200 overflow-hidden">
                  <button onClick={() => onQty(item.quantity - 1)} disabled={!canDec}
                    aria-label="Decrease" className="h-9 w-9 grid place-items-center hover:bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="h-9 min-w-[52px] px-2 grid place-items-center border-x-2 border-slate-200 font-bold text-slate-900 text-sm">
                    {item.quantity}
                  </span>
                  <button onClick={() => onQty(item.quantity + 1)}
                    aria-label="Increase" className="h-9 w-9 grid place-items-center hover:bg-slate-50 text-slate-700">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                {hasFixable && (
                  <button type="button" onClick={onFix}
                    className="inline-flex items-center gap-1.5 h-9 rounded-lg border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-3 text-xs font-bold transition">
                    <RefreshCw className="h-3.5 w-3.5" /> Fix to {verify.suggested.cartons} carton{verify.suggested.cartons === 1 ? '' : 's'} · {verify.suggested.quantity} pairs
                  </button>
                )}
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">{currency(verify?.current?.mrp ?? item.mrp)} × {item.quantity}</div>
                <div className="text-lg font-bold text-slate-900">{currency(total)}</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ---------------- helpers ---------------- */
function SummaryRow({ label, value, sub, free }) {
  return (
    <div className="flex items-baseline justify-between py-1.5">
      <span className={cn('text-sm', sub ? 'text-slate-400' : 'text-slate-600')}>{label}</span>
      <span className={cn(
        'font-semibold',
        free ? 'text-emerald-600' : sub ? 'text-slate-400 text-xs' : 'text-slate-900'
      )}>{value}</span>
    </div>
  )
}

function EmptyCart() {
  return (
    <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/50">
      <CardContent className="p-12 text-center">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
          <ShoppingCart className="h-8 w-8 text-slate-400" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Your cart is empty</h2>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add products from Explore to build a wholesale order. Minimum {FIXED_MOQ} pairs per product.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
          <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700">
            <Link href="/retailer/explore"><Sparkles className="h-4 w-4 mr-2" /> Explore Products</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/retailer/dashboard"><Package className="h-4 w-4 mr-2" /> Back to Dashboard</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
