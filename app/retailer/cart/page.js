'use client'

/**
 * Retailer Cart page — /retailer/cart
 *
 * Shows all localStorage-backed cart lines with editable quantity, MRP,
 * subtotal, GST (18%) and grand total. "Proceed to Payment" is a placeholder
 * until a payment gateway is wired up.
 */
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShoppingCart, Trash2, Minus, Plus, ChevronRight, ArrowRight, ShieldCheck,
  Sparkles, Package, ArrowLeft, Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useCart, FIXED_MOQ } from '@/hooks/use-cart'

function currency(n) { return '₹' + Number(n || 0).toLocaleString('en-IN') }

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, gst, total, totalCount, hydrated, clear } = useCart()
  const [toasting, setToasting] = useState(false)

  function proceedToPayment() {
    setToasting(true)
    setTimeout(() => setToasting(false), 3500)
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
                <SummaryRow label="Shipping" value="Calculated at checkout" sub />
                <div className="my-4 h-px bg-slate-100" />
                <div className="flex items-baseline justify-between">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-bold text-slate-900">{currency(total)}</span>
                </div>
                <Button
                  onClick={proceedToPayment}
                  size="lg"
                  className="w-full mt-5 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg shadow-blue-500/25"
                >
                  Proceed to Payment <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" /> Secure checkout · GST invoice
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toasting && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="rounded-2xl bg-slate-900 text-white shadow-2xl px-5 py-4 max-w-sm flex items-start gap-3">
              <div className="grid place-items-center h-8 w-8 rounded-lg bg-amber-500/20 shrink-0">
                <Info className="h-4 w-4 text-amber-300" />
              </div>
              <div>
                <div className="font-semibold text-sm">Payment gateway coming soon</div>
                <div className="mt-0.5 text-xs text-slate-300">
                  We&apos;re finalising the payment integration. Your cart is saved — you can complete checkout once it goes live.
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- Cart line ---------------- */
function CartLine({ item, onQty, onRemove }) {
  const canDec = item.quantity > FIXED_MOQ
  const total = item.mrp * item.quantity
  return (
    <Card className="rounded-2xl border-slate-200">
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
                <div className="mt-1 text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                  {item.color && <span>Color: <strong className="text-slate-700">{item.color}</strong></span>}
                  {item.size && <span>· Size: <strong className="text-slate-700">{item.size}</strong></span>}
                  {item.leadTime && <span className="text-slate-400">· Lead: {item.leadTime}</span>}
                </div>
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
              <div className="text-right">
                <div className="text-[11px] text-slate-500">{currency(item.mrp)} × {item.quantity}</div>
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
function SummaryRow({ label, value, sub }) {
  return (
    <div className="flex items-baseline justify-between py-1.5">
      <span className={cn('text-sm', sub ? 'text-slate-400' : 'text-slate-600')}>{label}</span>
      <span className={cn('font-semibold', sub ? 'text-slate-400 text-xs' : 'text-slate-900')}>{value}</span>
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
