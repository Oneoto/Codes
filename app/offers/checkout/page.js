'use client'

/**
 * /offers/checkout?sku=… — single-product "Buy Now" checkout for the offers
 * landing page. Login required (redirects to /login?next=…). Skips the cart
 * entirely: retailer picks cartons, fills delivery details, pays COD or
 * Razorpay. The server re-derives the offer price from the offers config
 * (source: 'offers'), so the client never sends a price.
 */
import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Loader2, Minus, Plus, ShieldCheck, Truck, Wallet, Banknote, ArrowRight,
  AlertCircle, Lock, PackageOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { computeTotals } from '@/lib/pricing/fees'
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

function Field({ label, error, children }) {
  return (
    <label className="block">
      <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1.5">{label}</div>
      {children}
      {error ? <div className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</div> : null}
    </label>
  )
}

const inputCls = (err) => cn(
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500',
  err ? 'border-red-400' : 'border-slate-200',
)

function OffersCheckoutInner() {
  const router = useRouter()
  const params = useSearchParams()
  const sku = params.get('sku') || ''
  const { user, loading: authLoading } = useAuthUser()

  const [product, setProduct] = useState(null)
  const [pageEnabled, setPageEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [cartons, setCartons] = useState(1)
  const [method, setMethod] = useState('cod')
  const [addr, setAddr] = useState(EMPTY_ADDR)
  const [errors, setErrors] = useState({})
  const [flash, setFlash] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const dest = `/offers/checkout?sku=${encodeURIComponent(sku)}`

  // Login gate
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?next=${encodeURIComponent(dest)}`)
    }
  }, [authLoading, user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Prefill from the logged-in user
  useEffect(() => {
    if (user) setAddr((a) => ({ ...a, fullName: a.fullName || user.name || '', email: a.email || user.email || '' }))
  }, [user])

  // Load the offer product (with prices — user is logged in)
  useEffect(() => {
    if (!sku) { setLoading(false); return }
    let alive = true
    fetch('/api/offers-page', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return
        if (!j?.page?.enabled) { setPageEnabled(false); return }
        const found = (j.page.products || []).find((p) => p.sku === sku)
        setProduct(found || null)
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [sku])

  const pairsPerCarton = Number(product?.pairsPerCarton) || 5
  const quantity = cartons * pairsPerCarton
  const totals = useMemo(() => {
    if (!product?.offerPrice) return null
    return computeTotals([{ mrp: product.offerPrice, quantity }])
  }, [product, quantity])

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
    if (addr.mobile.replace(/\D/g, '').length < 10) e.mobile = 'Enter 10-digit number'
    if (!addr.address.trim()) e.address = 'Required'
    if (!addr.city.trim()) e.city = 'Required'
    if (!addr.state.trim()) e.state = 'Select state'
    if (!/^\d{6}$/.test(addr.pincode.trim())) e.pincode = '6-digit pincode'
    setErrors(e)
    return Object.keys(e).length === 0
  }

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
        key: d.keyId,
        amount: d.amount,
        currency: d.currency,
        name: d.name,
        description: d.description,
        order_id: d.orderId,
        prefill: d.prefill,
        notes: d.notes,
        theme: { color: '#2563eb' },
        modal: { ondismiss: () => setSubmitting(false) },
        handler: async (response) => {
          const vr = await fetch('/api/razorpay/verify', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderData.id, ...response }),
          })
          const vd = await vr.json()
          if (!vd.ok) { setFlash(vd.error || 'Payment verification failed. Please contact support.'); setSubmitting(false); return }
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
    if (!product) return
    if (!validate()) { setFlash('Please fill all required fields.'); return }
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'offers',
          paymentMethod: method === 'online' ? 'razorpay' : 'cod',
          items: [{
            sku: product.sku,
            name: product.name,
            slug: product.slug,
            image: product.image,
            quantity,
            pairsPerCarton,
          }],
          address: { ...addr, mobile: addr.mobile.replace(/\D/g, '').slice(-10) },
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setFlash(data.error || 'Could not place the order. Please try again.')
        setSubmitting(false)
        return
      }
      if (method === 'online') {
        await payWithRazorpay(data.order)
      } else {
        router.replace(`/retailer/checkout/success?order=${encodeURIComponent(data.order.orderNumber || data.order.id)}`)
      }
    } catch {
      setFlash('Network error. Please try again.')
      setSubmitting(false)
    }
  }

  /* ---------- render ---------- */
  const busy = authLoading || loading
  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden">
      <header className="sticky top-0 z-30 backdrop-blur bg-white/85 border-b border-slate-200">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3 gap-2">
          <Link href="/" className="inline-flex items-center gap-2 shrink-0">
            <img src="/procur-logo.png" alt="Procur" className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Lock className="h-3.5 w-3.5 text-emerald-600" /> Secure checkout
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 md:py-8">
        {busy ? (
          <div className="flex items-center justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
        ) : !user ? null : !pageEnabled || !product ? (
          <div className="max-w-md mx-auto text-center py-20">
            <PackageOpen className="h-12 w-12 text-slate-300 mx-auto" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">This offer is no longer available</h1>
            <p className="mt-1 text-sm text-slate-500">The campaign may have ended or the product was removed.</p>
            <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700"><Link href="/offers">Back to offers</Link></Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* ---------- Left: form ---------- */}
            <div className="lg:col-span-3 space-y-5">
              <h1 className="text-xl md:text-2xl font-extrabold text-slate-900">Offer checkout</h1>

              {flash ? (
                <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {flash}
                </div>
              ) : null}

              {/* Payment method */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 space-y-3">
                <div className="text-sm font-bold text-slate-900">Payment method</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'cod', label: 'Cash on Delivery', icon: Banknote },
                    { key: 'online', label: 'Pay Online', icon: Wallet },
                  ].map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMethod(key)}
                      className={cn(
                        'rounded-xl border px-3 py-3 text-sm font-semibold flex items-center gap-2 transition',
                        method === key ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" /> <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery details */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 space-y-4">
                <div className="text-sm font-bold text-slate-900">Delivery details</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Full name *" error={errors.fullName}>
                    <input className={inputCls(errors.fullName)} value={addr.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="e.g. Rohit Sharma" />
                  </Field>
                  <Field label="Email *" error={errors.email}>
                    <input className={inputCls(errors.email)} type="email" value={addr.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" />
                  </Field>
                  <Field label="Mobile *" error={errors.mobile}>
                    <input className={inputCls(errors.mobile)} inputMode="numeric" value={addr.mobile} onChange={(e) => set('mobile', e.target.value)} placeholder="+91 98xxx xxxxx" />
                  </Field>
                  <Field label="Pincode *" error={errors.pincode}>
                    <input className={inputCls(errors.pincode)} inputMode="numeric" maxLength={6} value={addr.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} placeholder="6-digit pincode" />
                  </Field>
                </div>
                <Field label="Address *" error={errors.address}>
                  <AddressAutocomplete
                    value={addr.address}
                    onChange={(v) => set('address', v)}
                    onSelect={onSelectPlace}
                    placeholder="Shop / building, street, area…"
                  />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Landmark">
                    <input className={inputCls()} value={addr.landmark} onChange={(e) => set('landmark', e.target.value)} placeholder="Optional" />
                  </Field>
                  <Field label="City *" error={errors.city}>
                    <input className={inputCls(errors.city)} value={addr.city} onChange={(e) => set('city', e.target.value)} placeholder="City" />
                  </Field>
                  <Field label="State *" error={errors.state}>
                    <select className={inputCls(errors.state)} value={addr.state} onChange={(e) => set('state', e.target.value)}>
                      <option value="">Select state</option>
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
                <Field label="Order notes">
                  <textarea className={cn(inputCls(), 'min-h-[70px] resize-y')} value={addr.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Anything the seller should know (optional)" />
                </Field>
              </div>
            </div>

            {/* ---------- Right: summary ---------- */}
            <div className="lg:col-span-2">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 space-y-4 lg:sticky lg:top-20">
                <div className="flex gap-3">
                  <div className="h-20 w-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                    {product.image ? <img src={product.image} alt={product.name} className="w-full h-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0">
                    {product.discountPct > 0 ? (
                      <div className="inline-block rounded bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5">{product.discountPct}% OFF</div>
                    ) : null}
                    <div className="font-semibold text-slate-900 text-sm leading-snug line-clamp-2">{product.name}</div>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      <span className="font-extrabold text-slate-900">{currency(product.offerPrice)}</span>
                      {product.originalPrice > product.offerPrice ? <span className="text-xs text-slate-400 line-through">{currency(product.originalPrice)}</span> : null}
                      <span className="text-[10px] text-slate-500">/ pair</span>
                    </div>
                  </div>
                </div>

                {/* Carton stepper */}
                <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5">
                  <div>
                    <div className="text-xs font-bold text-slate-700">Cartons</div>
                    <div className="text-[11px] text-slate-500">{pairsPerCarton} pairs / carton · {quantity} pairs total</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setCartons((c) => Math.max(1, c - 1))} className="h-8 w-8 rounded-lg border border-slate-300 bg-white grid place-items-center text-slate-700 hover:bg-slate-100 disabled:opacity-40" disabled={cartons <= 1}>
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-extrabold text-slate-900">{cartons}</span>
                    <button type="button" onClick={() => setCartons((c) => Math.min(99, c + 1))} className="h-8 w-8 rounded-lg border border-slate-300 bg-white grid place-items-center text-slate-700 hover:bg-slate-100">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Totals */}
                {totals ? (
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-600"><span>Subtotal ({totals.totalCount} pairs)</span><span>{currency(totals.subtotal)}</span></div>
                    <div className="flex justify-between text-slate-600"><span>GST (18%)</span><span>{currency(totals.gst)}</span></div>
                    <div className="flex justify-between text-slate-600"><span>Platform fee</span><span>{currency(totals.platformFee)}</span></div>
                    <div className="flex justify-between text-slate-600"><span>Handling fee</span><span>{currency(totals.handlingFee)}</span></div>
                    <div className="flex justify-between text-slate-600"><span>Shipping</span><span className="text-emerald-600 font-semibold">FREE</span></div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-slate-900 text-base"><span>Total</span><span>{currency(totals.total)}</span></div>
                  </div>
                ) : null}

                <Button
                  onClick={placeOrder}
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {method === 'online' ? 'Pay & Place Order' : 'Place Order (COD)'} <ArrowRight className="h-4 w-4 ml-1" />
                </Button>

                <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Verified sellers</span>
                  <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-blue-600" /> Free shipping</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function OffersCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>}>
      <OffersCheckoutInner />
    </Suspense>
  )
}
