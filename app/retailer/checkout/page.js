'use client'

/**
 * Retailer Checkout page — /retailer/checkout
 *
 * Two-step: (1) pick payment method (2) if COD, fill delivery details.
 * Uses the OlaMaps-backed AddressAutocomplete component to pre-fill
 * city / state / pincode when a suggestion is selected.
 */
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight, Wallet, Banknote, ShieldCheck, Truck, ArrowRight,
  AlertCircle, Loader2, User, Mail, Phone, MapPin, Info, Tag, X, CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useCart } from '@/hooks/use-cart'
import AddressAutocomplete from '@/components/checkout/AddressAutocomplete'
import { useAuthUser } from '@/hooks/use-auth-user'

const STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Delhi','Jammu and Kashmir','Ladakh','Chandigarh','Andaman and Nicobar Islands',
  'Dadra and Nagar Haveli and Daman and Diu','Lakshadweep','Puducherry',
]

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const EMPTY_ADDR = {
  fullName: '', email: '', mobile: '', address: '', landmark: '',
  city: '', state: '', pincode: '', notes: '', placeId: null, location: null,
}

export default function CheckoutPage() {
  const router = useRouter()
  const { user } = useAuthUser()
  const { items, subtotal, gst, platformFee, handlingFee, total, totalCount, hydrated, clear, removeItem } = useCart()
  const [method, setMethod] = useState('cod')
  const [addr, setAddr] = useState({ ...EMPTY_ADDR, fullName: user?.name || '', email: user?.email || '' })
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [flash, setFlash] = useState('')

  // Promo code state
  const [promoInput, setPromoInput]   = useState('')
  const [promoBusy, setPromoBusy]     = useState(false)
  const [promoError, setPromoError]   = useState('')
  const [appliedPromo, setAppliedPromo] = useState(null)  // { code, kind, value, description, discount, id }

  const discount = appliedPromo ? Math.min(Number(appliedPromo.discount || 0), total) : 0
  const payable  = Math.max(0, total - discount)

  // If the cart changes materially, silently re-validate the applied promo so
  // the retailer doesn't submit an order at a stale discount.
  useMemo(() => {
    if (!appliedPromo) return
    if (items.length === 0) { setAppliedPromo(null); return }
    // Debounced re-check without disturbing the UI: call /api/promo/validate
    // in the background. If the promo becomes ineligible, drop it and warn.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/promo/validate', {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: appliedPromo.code,
            items: items.map((it) => ({ sku: it.sku, mrp: it.mrp, quantity: it.quantity })),
          }),
        })
        const d = await res.json().catch(() => ({}))
        if (!res.ok || !d.ok) {
          setAppliedPromo(null)
          setPromoError(d.error || 'Promo no longer applies to this cart.')
          return
        }
        if (Number(d.discount) !== Number(appliedPromo.discount)) {
          setAppliedPromo({ ...appliedPromo, ...d.promo, discount: d.discount })
        }
      } catch { /* silent */ }
    }, 250)
    return () => clearTimeout(timer)
  }, [subtotal, totalCount])

  // Prefill from user once auth is loaded
  useMemo(() => {
    if (user && !addr.fullName && !addr.email) {
      setAddr((a) => ({ ...a, fullName: user.name || '', email: user.email || '' }))
    }
  }, [user])

  function set(k, v) { setAddr((a) => ({ ...a, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }

  function onSelectPlace(place) {
    setAddr((a) => ({
      ...a,
      address: place.formattedAddress || a.address,
      city: place.city || a.city,
      state: place.state || a.state,
      pincode: place.pincode || a.pincode,
      placeId: place.placeId || null,
      location: place.location || null,
    }))
  }

  function validate() {
    const e = {}
    if (!addr.fullName.trim()) e.fullName = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(addr.email)) e.email = 'Valid email required'
    const mob = addr.mobile.replace(/\D/g, '')
    if (mob.length < 10) e.mobile = 'Enter 10-digit number'
    if (!addr.address.trim()) e.address = 'Required'
    if (!addr.city.trim()) e.city = 'Required'
    if (!addr.state.trim()) e.state = 'Select state'
    if (!/^\d{6}$/.test(addr.pincode.trim())) e.pincode = '6-digit pincode'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function applyPromo() {
    setPromoError('')
    const code = promoInput.trim().toUpperCase()
    if (!code) { setPromoError('Enter a promo code first.'); return }
    if (items.length === 0) { setPromoError('Add items before applying a code.'); return }
    setPromoBusy(true)
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          items: items.map((it) => ({ sku: it.sku, mrp: it.mrp, quantity: it.quantity })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        setPromoError(data.error || 'Promo not applicable.')
        return
      }
      setAppliedPromo({ ...data.promo, discount: data.discount })
      setPromoInput('')
    } catch {
      setPromoError('Network error while validating the code.')
    } finally {
      setPromoBusy(false)
    }
  }

  function removePromo() {
    setAppliedPromo(null)
    setPromoError('')
    setPromoInput('')
  }

  // Loads Razorpay's Checkout script once. No-op after first call.
  function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') return reject(new Error('no window'))
      if (window.Razorpay) return resolve()
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => resolve()
      s.onerror = () => reject(new Error('Failed to load Razorpay Checkout.'))
      document.body.appendChild(s)
    })
  }

  // Opens Razorpay Checkout for an already-created marketplace order. On
  // successful verification the retailer is routed to the success page. On
  // dismiss/failure the order stays in "created" state so they can retry.
  async function payWithRazorpay(orderData) {
    try {
      await loadRazorpayScript()
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderData.id }),
      })
      const d = await res.json()
      if (!d.ok) { setFlash(d.error || 'Could not initialise payment.'); setSubmitting(false); return }
      const rzp = new window.Razorpay({
        key:      d.keyId,
        amount:   d.amount,
        currency: d.currency,
        name:     d.name,
        description: d.description,
        order_id: d.orderId,
        prefill:  d.prefill,
        notes:    d.notes,
        theme:    { color: '#2563eb' },
        modal:    { ondismiss: () => setSubmitting(false) },
        handler: async (response) => {
          const vr = await fetch('/api/razorpay/verify', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderData.id, ...response }),
          })
          const vd = await vr.json()
          if (!vd.ok) { setFlash(vd.error || 'Payment verification failed. Please contact support.'); setSubmitting(false); return }
          clear()
          router.replace(`/retailer/checkout/success?order=${encodeURIComponent(orderData.orderNumber || orderData.id)}`)
        },
      })
      rzp.on('payment.failed', (resp) => {
        setFlash(resp?.error?.description || 'Payment failed. Please try again.')
        setSubmitting(false)
      })
      rzp.open()
    } catch (err) {
      setFlash(err?.message || 'Could not open Razorpay Checkout.')
      setSubmitting(false)
    }
  }

  async function placeOrder() {
    setFlash('')
    if (!validate()) {
      setFlash('Please fill all required fields.')
      return
    }
    if (items.length === 0) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: method === 'online' ? 'razorpay' : 'cod',
          items: items.map((it) => ({
            sku: it.sku, name: it.name, slug: it.slug, image: it.image,
            mrp: it.mrp, quantity: it.quantity, color: it.color, size: it.size,
          })),
          address: {
            ...addr,
            mobile: addr.mobile.replace(/\D/g, '').slice(-10),
          },
          promoCode: appliedPromo?.code || null,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        // Special handling: promo became invalid at insert time. Drop it and let the user retry.
        if (data.code === 'PROMO_INVALID' || data.code === 'INELIGIBLE' || data.code === 'RACE') {
          setAppliedPromo(null)
          setFlash(data.error || 'The promo code is no longer valid. Please review the total and try again.')
        } else if (data.code === 'UNKNOWN_SKU') {
          // Cart contains products that no longer exist in the catalog
          // (e.g. they were deleted after this cart was created).
          // Auto-prune those lines so the user can retry immediately.
          const badSet = new Set(
            (Array.isArray(data.unknownSkus) ? data.unknownSkus : [])
              .map((s) => String(s))
          )
          const removed = items.filter((it) => badSet.has(String(it.sku)))
          removed.forEach((it) => removeItem(it.id))
          const remaining = items.length - removed.length
          if (removed.length && remaining === 0) {
            setFlash(`Your cart contained ${removed.length} product${removed.length > 1 ? 's' : ''} that ${removed.length > 1 ? 'are' : 'is'} no longer available. We\u2019ve cleared your cart — please add fresh items to continue.`)
          } else if (removed.length) {
            setFlash(`We removed ${removed.length} unavailable product${removed.length > 1 ? 's' : ''} from your cart. Please review your order and place it again.`)
          } else {
            setFlash(data.error || 'Some items in your cart are no longer available. Please refresh and try again.')
          }
        } else {
          setFlash(data.error || 'Something went wrong. Please try again.')
        }
      } else {
        // Success — order created. Branch by payment method:
        //   • COD: clear cart and go to order confirmation (existing flow)
        //   • Online (Razorpay): open Checkout modal; on paid, redirect to
        //     the /checkout/success page. Do NOT clear cart yet in case
        //     they dismiss the modal — payWithRazorpay handles cleanup.
        if (method === 'online') {
          await payWithRazorpay(data.order)
          return
        }
        clear()
        router.replace(`/retailer/orders/${data.order.id}?just_placed=1`)
      }
    } catch {
      setFlash('Network error. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="h-8 w-40 rounded bg-slate-100 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 grid place-items-center">
          <Wallet className="h-7 w-7 text-slate-400" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">Add some products before checking out.</p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/explore">Browse products</Link>
        </Button>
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
          <Link href="/retailer/cart" className="hover:text-slate-900">Cart</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Checkout</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Checkout</h1>
      </div>

      <div className="grid lg:grid-cols-[1fr,380px] gap-6">
        {/* Left column */}
        <div className="space-y-4">
          {/* Payment method */}
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-4">Payment Method</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <PaymentTile
                  active={method === 'cod'}
                  onClick={() => setMethod('cod')}
                  icon={Banknote}
                  title="Cash on Delivery"
                  subtitle="Pay when you receive"
                  badge="Available"
                  badgeTone="emerald"
                />
                <PaymentTile
                  active={method === 'online'}
                  onClick={() => setMethod('online')}
                  icon={Wallet}
                  title="Online Payment"
                  subtitle="UPI · Cards · Netbanking"
                  badge="Razorpay"
                  badgeTone="blue"
                />
              </div>
            </CardContent>
          </Card>

          {/* Delivery details \u2014 shown for BOTH COD and online (Razorpay).
              We need the shipping address regardless of payment method so
              the seller can dispatch to the retailer. */}
          <AnimatePresence mode="wait">
            {(method === 'cod' || method === 'online') ? (
              <motion.div key="cod" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card className="rounded-2xl border-slate-200">
                  <CardContent className="p-6 md:p-7">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                      <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">Delivery Details</h2>
                      <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                        <Info className="h-3 w-3" /> All fields marked * are required
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <TextField label="Full Name" required icon={User} error={errors.fullName}>
                        <input value={addr.fullName} onChange={(e) => set('fullName', e.target.value)}
                          placeholder="Ravi Kumar" required className="tf" />
                      </TextField>
                      <TextField label="Email" required icon={Mail} error={errors.email}>
                        <input value={addr.email} onChange={(e) => set('email', e.target.value)}
                          type="email" placeholder="ravi@shop.com" required className="tf" />
                      </TextField>
                    </div>

                    <TextField label="Mobile Number" required icon={Phone} error={errors.mobile} className="mt-4">
                      <div className="flex items-stretch rounded-xl border border-slate-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100 transition overflow-hidden">
                        <span className="grid place-items-center px-3 bg-slate-50 border-r border-slate-200 text-sm font-semibold text-slate-700">+91</span>
                        <input value={addr.mobile}
                          onChange={(e) => set('mobile', e.target.value.replace(/\D/g, '').slice(0, 10))}
                          type="tel" inputMode="numeric" placeholder="98765 43210" required
                          className="flex-1 h-11 px-3 outline-none text-sm bg-white" />
                      </div>
                    </TextField>

                    <TextField label="Delivery Address" required icon={MapPin} error={errors.address}
                      className="mt-4" hint="Type to search — powered by OlaMaps">
                      <AddressAutocomplete
                        value={addr.address}
                        onChange={(v) => set('address', v)}
                        onSelect={onSelectPlace}
                        placeholder="Shop no, street, area…"
                        required
                      />
                    </TextField>

                    <TextField label="Landmark (optional)" className="mt-4">
                      <input value={addr.landmark} onChange={(e) => set('landmark', e.target.value)}
                        placeholder="Near XYZ Market" className="tf" />
                    </TextField>

                    <div className="grid sm:grid-cols-3 gap-4 mt-4">
                      <TextField label="City" required error={errors.city}>
                        <input value={addr.city} onChange={(e) => set('city', e.target.value)}
                          placeholder="Mumbai" required className="tf" />
                      </TextField>
                      <TextField label="State" required error={errors.state}>
                        <select value={addr.state} onChange={(e) => set('state', e.target.value)}
                          required className="tf">
                          <option value="">Select state…</option>
                          {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </TextField>
                      <TextField label="Pincode" required error={errors.pincode}>
                        <input value={addr.pincode}
                          onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                          inputMode="numeric" placeholder="400001" required className="tf" />
                      </TextField>
                    </div>

                    <TextField label="Order Notes for the Seller (optional)" icon={Info} className="mt-4">
                      <textarea value={addr.notes} onChange={(e) => set('notes', e.target.value)}
                        rows={3} maxLength={800}
                        placeholder="e.g. Please pack size 8 and 9 in separate cartons · Handle with care · Deliver between 10 AM and 6 PM only."
                        className="tf min-h-[84px]" />
                      <div className="mt-1 text-[11px] text-slate-500 flex items-center justify-between">
                        <span>These notes reach the seller&apos;s packing slip so the warehouse team follows your instructions.</span>
                        <span className={cn('font-mono', addr.notes.length > 700 && 'text-amber-700 font-semibold')}>{addr.notes.length}/800</span>
                      </div>
                    </TextField>

                    <style dangerouslySetInnerHTML={{ __html: `
                      .tf {
                        width: 100%; height: 44px; padding: 0 12px;
                        border-radius: 12px; border: 1px solid #e2e8f0;
                        background: #fff; color: #0f172a; font-size: 14px; outline: none;
                        transition: border-color .15s, box-shadow .15s;
                      }
                      textarea.tf { padding: 10px 12px; height: auto; }
                      .tf:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgb(219 234 254); }
                    `}} />
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div key="online" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card className="rounded-2xl border-slate-200 bg-slate-50/60">
                  <CardContent className="p-8 text-center">
                    <div className="mx-auto h-12 w-12 rounded-xl bg-slate-200 grid place-items-center">
                      <Wallet className="h-6 w-6 text-slate-500" />
                    </div>
                    <h3 className="mt-3 font-bold text-slate-900">Online payment coming soon</h3>
                    <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
                      We&apos;re finalising the UPI / Cards / Netbanking integration. Meanwhile, please choose Cash on Delivery to place your order.
                    </p>
                    <Button onClick={() => setMethod('cod')} className="mt-4 rounded-xl bg-blue-600 hover:bg-blue-700">
                      Switch to Cash on Delivery
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right column — Order summary */}
        <div>
          <Card className="rounded-2xl border-slate-200 sticky top-[92px]">
            <CardContent className="p-6">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3">Order Summary</div>

              <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
                {items.map((it) => (
                  <div key={it.id} className="flex gap-3">
                    <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      {it.image && <Image src={it.image} alt="" fill sizes="56px" className="object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{it.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {it.color && `${it.color} · `}{it.size} · Qty {it.quantity}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-900 shrink-0">{currency(it.mrp * it.quantity)}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 h-px bg-slate-100" />
              <SummaryRow label={`Subtotal (${totalCount} pairs)`} value={currency(subtotal)} />
              <SummaryRow label="GST (18%)" value={currency(gst)} />
              <SummaryRow label="Platform Fee" value={currency(platformFee)} />
              <SummaryRow label="Handling Fee" value={currency(handlingFee)} />
              <SummaryRow label="Shipping" value="FREE" free />

              {/* Promo code input / applied state */}
              <div className="mt-3">
                {appliedPromo ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span className="font-mono text-xs font-bold text-emerald-800 truncate">{appliedPromo.code}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white font-bold uppercase tracking-widest">
                            {appliedPromo.kind === 'percent' ? `${appliedPromo.value}% off` : `Flat ₹${appliedPromo.value}`}
                          </span>
                        </div>
                        {appliedPromo.description && (
                          <div className="mt-1 text-[11px] text-emerald-800/80 line-clamp-2">{appliedPromo.description}</div>
                        )}
                        <div className="mt-1 text-[11px] text-emerald-800 font-semibold">You save {currency(discount)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={removePromo}
                        aria-label="Remove promo code"
                        className="shrink-0 h-7 w-7 grid place-items-center rounded-md text-emerald-700 hover:bg-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-500 outline-none"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-600">
                      <Tag className="h-3 w-3 text-blue-600" /> Have a promo code?
                    </label>
                    <form onSubmit={(e) => { e.preventDefault(); applyPromo() }} className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); setPromoError('') }}
                        placeholder="Enter code"
                        maxLength={24}
                        className={cn(
                          'flex-1 h-10 rounded-xl border px-3 text-sm font-mono uppercase tracking-wider outline-none transition',
                          promoError
                            ? 'border-red-300 bg-red-50 focus:ring-4 focus:ring-red-100'
                            : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
                        )}
                      />
                      <Button
                        type="submit"
                        disabled={promoBusy || !promoInput.trim() || items.length === 0}
                        className="rounded-xl h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-60"
                      >
                        {promoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                      </Button>
                    </form>
                    {promoError && (
                      <div className="mt-1.5 text-[11px] text-red-600 inline-flex items-center gap-1">
                        <AlertCircle className="h-3 w-3 shrink-0" /> {promoError}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {discount > 0 && (
                <div className="mt-3 flex items-baseline justify-between py-1.5">
                  <span className="text-sm text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <Tag className="h-3.5 w-3.5" /> Discount ({appliedPromo?.code})
                  </span>
                  <span className="font-bold text-emerald-700">- {currency(discount)}</span>
                </div>
              )}

              <div className="my-2 h-px bg-slate-100" />
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-slate-900">Total</span>
                <span className="text-2xl font-bold text-slate-900">{currency(payable)}</span>
              </div>

              <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-800 inline-flex items-start gap-2">
                <Banknote className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Keep <strong>{currency(payable)}</strong> ready in cash for the courier partner.</span>
              </div>

              {flash && (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{flash}</span>
                </div>
              )}

              <Button
                onClick={placeOrder}
                size="lg"
                disabled={submitting}
                className={cn(
                  'w-full mt-4 h-12 rounded-xl font-semibold shadow-lg text-white transition',
                  method === 'cod'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'
                    : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25'
                )}
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> {method === 'online' ? 'Opening payment\u2026' : 'Placing order\u2026'}</>
                ) : method === 'online' ? (
                  <>Pay {currency(payable)} <ArrowRight className="h-4 w-4 ml-2" /></>
                ) : (
                  <>Place Order \u00b7 {currency(payable)} <ArrowRight className="h-4 w-4 ml-2" /></>
                )}
              </Button>

              <div className="mt-4 flex flex-col gap-1.5 text-[11px] text-slate-500">
                <div className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Secure checkout · GST invoice included</div>
                <div className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> Free shipping · 3-7 day dispatch</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ---------------- small components ---------------- */

function PaymentTile({ active, onClick, icon: Icon, title, subtitle, badge, badgeTone }) {
  const tones = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    slate:   'bg-slate-100 text-slate-700 border-slate-200',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'text-left rounded-xl border-2 p-4 transition',
        active ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-slate-200 hover:border-slate-400'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={cn('h-9 w-9 rounded-lg grid place-items-center', active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600')}>
          <Icon className="h-5 w-5" />
        </div>
        <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', tones[badgeTone] || tones.slate)}>{badge}</span>
      </div>
      <div className="mt-3 font-bold text-slate-900">{title}</div>
      <div className="text-xs text-slate-500">{subtitle}</div>
    </button>
  )
}

function TextField({ label, required, icon: Icon, error, hint, className, children }) {
  return (
    <label className={cn('block', className)}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
          {Icon && <Icon className="h-3 w-3 text-slate-400" />}
          {label}{required && <span className="text-red-500">*</span>}
        </span>
        {error && <span className="text-[10px] text-red-600">{error}</span>}
      </div>
      {children}
      {hint && !error && <div className="mt-1 text-[10px] text-slate-500">{hint}</div>}
    </label>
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
