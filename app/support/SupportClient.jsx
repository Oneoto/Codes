'use client'

/**
 * /support — public help center + contact form.
 *
 * Sections:
 *   1. Hero with search-style input (visual only for now — filters FAQ live).
 *   2. Popular help cards (jump-links to FAQ groups).
 *   3. FAQ accordion — filterable by text.
 *   4. Contact form — posts to /api/support/tickets, shows success chip.
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  LifeBuoy, Search, ChevronDown, PhoneCall, Mail, Sparkles, ShieldCheck,
  Package, CreditCard, Store, Wrench, Loader2, CheckCircle2, Send,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const FAQS = [
  { id: 'signup', g: 'onboarding', q: 'How do I sign up as a manufacturer or retailer?',
    a: 'Head to /get-started, pick your role, and fill in your business + GST details. You’ll set a password on Step 2, verify your mobile via OTP, and land straight on your dashboard.' },
  { id: 'kyc', g: 'onboarding', q: 'How long does KYC verification take?',
    a: 'GST + PAN checks are usually instant via our verification partner. If a manual review is needed, expect it within one business day — you’ll see the status change on your dashboard.' },
  { id: 'price-hidden', g: 'products', q: 'Why can’t I see prices on a storefront?',
    a: 'Prices are gated behind login on public storefronts to protect wholesale rates. Sign in as a verified retailer to unlock B2B pricing across every storefront.' },
  { id: 'order-tracking', g: 'orders', q: 'How do I track my order?',
    a: 'Every order gets a tracking link on your Orders page. Once the manufacturer assigns a courier, the tracking updates automatically — you’ll also get an email notification.' },
  { id: 'refund', g: 'billing', q: 'How do refunds work?',
    a: 'Cancelled or returned orders trigger an automatic refund to the original payment method. Refunds typically settle within 5-7 business days — our refund policy page has the full breakdown.' },
  { id: 'password', g: 'account', q: 'How do I reset my password?',
    a: 'Head to your profile page (top-right menu → Profile) and use the “Change password” card. If you’ve forgotten your current password, our support team can reset it for you.' },
  { id: 'storefront-qr', g: 'products', q: 'What is the QR poster and how do I get one?',
    a: 'Every verified manufacturer gets a printable A4 poster with their storefront QR code. Head to Seller Dashboard → Storefront → Poster, pick a colour theme, tag it, and print or download the PNG.' },
  { id: 'payout', g: 'billing', q: 'When do I get paid for my orders?',
    a: 'Manufacturer payouts run every Monday for the previous week’s completed orders. Payouts are settled directly to your registered bank account via NEFT/UPI.' },
]

const FAQ_GROUPS = [
  { slug: 'onboarding', label: 'Onboarding & KYC',    icon: Sparkles,    tone: 'bg-orange-100 text-orange-700 ring-orange-200' },
  { slug: 'products',   label: 'Products & Storefront', icon: Store,     tone: 'bg-blue-100 text-blue-700 ring-blue-200' },
  { slug: 'orders',     label: 'Orders & Delivery',   icon: Package,     tone: 'bg-emerald-100 text-emerald-700 ring-emerald-200' },
  { slug: 'billing',    label: 'Billing & Payouts',   icon: CreditCard,  tone: 'bg-purple-100 text-purple-700 ring-purple-200' },
  { slug: 'account',    label: 'Account & Security',  icon: ShieldCheck, tone: 'bg-rose-100 text-rose-700 ring-rose-200' },
  { slug: 'technical',  label: 'Technical & Tools',   icon: Wrench,      tone: 'bg-slate-100 text-slate-700 ring-slate-200' },
]

const CATEGORIES = [
  { slug: 'general',    label: 'General question' },
  { slug: 'onboarding', label: 'Onboarding / KYC' },
  { slug: 'products',   label: 'Products / Storefront' },
  { slug: 'orders',     label: 'Orders / Delivery' },
  { slug: 'billing',    label: 'Billing / Payouts' },
  { slug: 'technical',  label: 'Technical issue' },
  { slug: 'other',      label: 'Other' },
]

export default function SupportClient() {
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)

  const [form, setForm] = useState({ name: '', email: '', category: 'general', subject: '', message: '' })
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return FAQS
    return FAQS.filter((f) => (f.q + ' ' + f.a).toLowerCase().includes(term))
  }, [q])

  async function submit(e) {
    e.preventDefault()
    setErr(''); setSending(true)
    try {
      const r = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const d = await r.json()
      if (r.ok && d.ok) { setDone(true); setForm({ name: '', email: '', category: 'general', subject: '', message: '' }) }
      else setErr(d.error || 'Something went wrong. Please try again.')
    } catch {
      setErr('Network error. Please try again.')
    } finally { setSending(false) }
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="h-20 md:h-24" aria-hidden />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-orange-300/40 blur-3xl" />
          <div className="absolute top-20 right-0 h-80 w-80 rounded-full bg-sky-300/25 blur-3xl" />
        </div>
        <div className="container mx-auto px-4 pt-10 md:pt-14 pb-8 md:pb-12 relative">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ring-slate-200 shadow-sm text-slate-700">
              <LifeBuoy className="h-3.5 w-3.5 text-orange-500" /> Procur Help Center
            </div>
            <h1 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Need a hand? <span className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent">We’ve got you.</span>
            </h1>
            <p className="mt-3 text-slate-600 md:text-lg">Common questions, quick answers, and a direct line to our support desk.</p>
            <div className="mt-6 relative max-w-2xl mx-auto">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500 blur-lg opacity-20" />
              <div className="relative flex items-center bg-white rounded-2xl shadow-xl ring-1 ring-slate-200">
                <Search className="ml-4 h-5 w-5 text-slate-400 shrink-0" />
                <input value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder="Search FAQs (payouts, KYC, orders…)"
                  className="flex-1 h-14 md:h-16 px-3 md:px-4 bg-transparent focus:outline-none text-base md:text-lg" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Help topic tiles */}
      <section className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {FAQ_GROUPS.map((g) => {
            const Icon = g.icon
            return (
              <a key={g.slug} href={`#${g.slug}`}
                onClick={() => setQ(g.label.split(' ')[0])}
                className={cn('rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-start gap-2')}>
                <div className={cn('h-8 w-8 rounded-lg grid place-items-center ring-1', g.tone)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-sm font-bold text-slate-900">{g.label}</div>
              </a>
            )
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="container mx-auto px-4 py-6 md:py-10">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Frequently asked</h2>
        <p className="text-sm text-slate-500 mt-1">{filtered.length} question{filtered.length === 1 ? '' : 's'} match your search.</p>
        <div className="mt-5 rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-slate-500">No matches. Try a different keyword or send us a message below.</div>
          ) : filtered.map((f) => {
            const open = openId === f.id
            return (
              <button key={f.id} onClick={() => setOpenId(open ? null : f.id)}
                className="w-full text-left p-5 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="font-semibold text-slate-900">{f.q}</div>
                  <ChevronDown className={cn('h-4 w-4 text-slate-400 shrink-0 mt-1 transition-transform', open && 'rotate-180')} />
                </div>
                {open && <div className="mt-3 text-slate-600 leading-relaxed">{f.a}</div>}
              </button>
            )
          })}
        </div>
      </section>

      {/* Contact form */}
      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="grid lg:grid-cols-[1fr,320px] gap-6 md:gap-10">
          <Card className="rounded-3xl border-slate-200 shadow-sm">
            <CardContent className="p-5 md:p-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-orange-800 ring-1 ring-orange-200">
                <Send className="h-3 w-3" /> Contact us
              </div>
              <h2 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Can’t find your answer?</h2>
              <p className="text-sm text-slate-500 mt-1">Fill this in and our support desk will get back within one business day.</p>

              {done ? (
                <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-emerald-900">
                  <div className="inline-flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5" /> Ticket submitted</div>
                  <p className="text-sm mt-1 text-emerald-800">Thanks! We’ve logged your ticket and our team will email you at <b>{form.email || 'the address you provided'}</b> shortly.</p>
                  <Button variant="outline" size="sm" className="mt-4 rounded-lg" onClick={() => setDone(false)}>Send another</Button>
                </div>
              ) : (
                <form onSubmit={submit} className="mt-6 grid md:grid-cols-2 gap-4">
                  <Field label="Your name">
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                  </Field>
                  <Field label="Email *">
                    <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                  </Field>
                  <Field label="Category">
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 bg-white">
                      {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Subject *">
                    <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                  </Field>
                  <div className="md:col-span-2">
                    <Field label="How can we help? *">
                      <textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                        minLength={10} maxLength={4000} rows={6}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                      <div className="text-[11px] text-slate-400 text-right">{form.message.length}/4000</div>
                    </Field>
                  </div>
                  {err && <div className="md:col-span-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{err}</div>}
                  <div className="md:col-span-2 flex items-center justify-end">
                    <Button type="submit" disabled={sending} size="lg" className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white">
                      {sending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending…</> : <>Send message <Send className="h-4 w-4 ml-2" /></>}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Right rail contact strip */}
          <aside className="space-y-4">
            <Card className="rounded-2xl border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Prefer a call?</div>
                <a href="tel:+919986657411" className="mt-2 flex items-center gap-3 group">
                  <div className="h-10 w-10 rounded-xl bg-orange-100 text-orange-700 grid place-items-center ring-1 ring-orange-200">
                    <PhoneCall className="h-5 w-5" />
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors">+91 99866 57411</div>
                </a>
                <div className="text-[11px] text-slate-500 mt-1">Mon–Sat, 9am–7pm IST</div>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Email us directly</div>
                <a href="mailto:support@procur.in" className="mt-2 flex items-center gap-3 group">
                  <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 grid place-items-center ring-1 ring-blue-200">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">support@procur.in</div>
                </a>
                <div className="text-[11px] text-slate-500 mt-1">We respond within a business day.</div>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-slate-200 shadow-sm bg-slate-50/60">
              <CardContent className="p-5">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Handy links</div>
                <ul className="mt-2 space-y-1.5 text-sm">
                  <li><Link href="/get-started" className="text-slate-700 hover:text-orange-600">Sign up as manufacturer/retailer</Link></li>
                  <li><Link href="/refund-policy" className="text-slate-700 hover:text-orange-600">Refund policy</Link></li>
                  <li><Link href="/terms" className="text-slate-700 hover:text-orange-600">Terms of service</Link></li>
                  <li><Link href="/privacy" className="text-slate-700 hover:text-orange-600">Privacy policy</Link></li>
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </main>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-widest font-bold text-slate-500">{label}</div>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}
