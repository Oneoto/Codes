'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import {
  ShoppingBag, Factory, Store, Search, ShieldCheck, Truck, CreditCard, TrendingUp,
  Star, Menu, X, ChevronDown, Check, ArrowRight, Sparkles, BarChart3, Package,
  MessageSquare, Users, Zap, Globe, Award, PhoneCall, Mail, MapPin, Linkedin,
  Facebook, Instagram, Youtube, PlayCircle, Boxes, LineChart, BadgeCheck, Layers,
  Flame, Baby, Briefcase, GraduationCap, Waves, HardHat, Footprints, Sun, Moon,
  Warehouse, Rocket,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import CategorySection from '@/components/category-section'
import LaunchEditionSection from '@/components/launch-edition-section'
import Header from '@/components/nav/Header'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid
} from 'recharts'

/* ------------------------------ CONSTANTS ------------------------------ */
const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'Manufacturers', href: '#manufacturers' },
  { label: 'Retailers', href: '#retailers' },
  { label: 'Categories', href: '#categories' },
  { label: 'How It Works', href: '#workflow' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
]

const STATS = [
  { value: 2000, suffix: '+', label: 'Manufacturers' },
  { value: 50000, suffix: '+', label: 'Retailers' },
  { value: 1000000, suffix: '+', label: 'Products' },
  { value: 500, prefix: '\u20B9', suffix: 'Cr+', label: 'Business Facilitated' },
]

const FEATURES = [
  { icon: BadgeCheck, title: 'Verified Manufacturers', desc: 'Every supplier is GST and business verified for complete trust.' },
  { icon: TrendingUp, title: 'Bulk Wholesale Pricing', desc: 'Get the best factory prices with transparent MOQ-based tiers.' },
  { icon: ShieldCheck, title: 'Secure Payments', desc: 'Safe, reliable transactions with escrow and buyer protection.' },
  { icon: Truck, title: 'Fast Delivery', desc: 'Integrated logistics partners across every PIN code in India.' },
  { icon: Search, title: 'Smart Search', desc: 'Advanced product discovery with powerful category filters.' },
  { icon: Sparkles, title: 'Business Growth', desc: 'Insights, promotions & leads that help both sides grow faster.' },
]

const MANUFACTURER_BENEFITS = [
  'Free Business Profile',
  'Unlimited Product Listings',
  'Wholesale Order Management',
  'Analytics Dashboard',
  'Inventory Management',
  'Payment Tracking',
  'Verified Buyer Network',
]

const RETAILER_BENEFITS = [
  'Thousands of Products',
  'Factory Direct Pricing',
  'Compare Manufacturers',
  'Bulk Ordering',
  'Easy Reordering',
  'Verified Suppliers',
  'Order Tracking',
]

const TESTIMONIALS = [
  {
    name: 'Rakesh Agarwal', role: 'Manufacturer, Agarwal Footwear', location: 'Agra, UP',
    text: 'Since joining Procur we have onboarded 400+ retailers across 12 states. Our monthly order volume grew 3.2x in six months.',
    avatar: 'https://i.pravatar.cc/120?img=12', rating: 5,
  },
  {
    name: 'Priya Sharma', role: 'Retailer, Sharma Shoe Palace', location: 'Jaipur, RJ',
    text: 'Comparing manufacturers side by side is a game-changer. Factory pricing plus verified GST gives me complete peace of mind.',
    avatar: 'https://i.pravatar.cc/120?img=47', rating: 5,
  },
  {
    name: 'Mohammed Iqbal', role: 'Distributor, Iqbal Enterprises', location: 'Mumbai, MH',
    text: 'The bulk ordering flow, secure payments and shipping visibility make this feel like the Alibaba India has been waiting for.',
    avatar: 'https://i.pravatar.cc/120?img=68', rating: 5,
  },
]

const PRICING = [
  {
    name: 'Starter', price: 'Free', period: '', highlight: false,
    features: ['Product Listing (up to 25)', 'Basic Dashboard', 'Standard Support', 'Verified Buyer Access'],
    cta: 'Start Free',
  },
  {
    name: 'Professional', price: '\u20B91,999', period: '/month', highlight: true,
    features: ['Unlimited Listings', 'Advanced Analytics', 'Priority Support', 'Featured Products', 'Bulk Inquiry Manager'],
    cta: 'Go Professional',
  },
  {
    name: 'Enterprise', price: 'Custom', period: '', highlight: false,
    features: ['Dedicated Account Manager', 'API Access', 'ERP Integration', 'Priority Listing', 'Custom SLAs'],
    cta: 'Contact Sales',
  },
]

const FAQS = [
  { q: 'How does the marketplace work?', a: 'Manufacturers list their catalog with wholesale pricing and MOQs. Retailers browse verified suppliers, compare prices, and place bulk orders. Payments are held securely and released on confirmed delivery.' },
  { q: 'Who can register?', a: 'Any GST-registered footwear manufacturer, wholesaler, distributor, or retailer in India can register free of cost.' },
  { q: 'Is GST mandatory?', a: 'Yes. GST verification is mandatory for both manufacturers and retailers to keep the marketplace trusted and compliant.' },
  { q: 'How are payments secured?', a: 'All transactions run through our escrow-backed payments layer. Funds are released to the manufacturer only after the retailer confirms goods.' },
  { q: 'Can manufacturers manage inventory?', a: 'Absolutely. The seller dashboard includes real-time inventory, SKU-level stock alerts, and bulk CSV upload for large catalogs.' },
  { q: 'What is the commission?', a: 'Zero commission on the Starter plan. Professional and Enterprise plans use a flat subscription with no order-value cut.' },
]

const WORKFLOW = [
  { icon: Factory, label: 'Manufacturer' },
  { icon: Package, label: 'Upload Products' },
  { icon: Store, label: 'Retailers Browse' },
  { icon: Boxes, label: 'Bulk Orders' },
  { icon: CreditCard, label: 'Payments' },
  { icon: Truck, label: 'Shipping' },
  { icon: BadgeCheck, label: 'Delivery' },
]

/* ------------------------------ HELPERS ------------------------------ */
function useCountUp(target, duration = 1600) {
  const [val, setVal] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  useEffect(() => {
    if (!inView || started.current) return
    started.current = true
    const start = performance.now()
    let raf
    const step = (t) => {
      const p = Math.min((t - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(Math.floor(eased * target))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, target, duration])
  return { ref, val }
}

const fmt = (n) => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(n % 1_000 ? 1 : 0).replace(/\.0$/, '') + 'K'
  return n.toString()
}

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] } }),
}

/* ------------------------------ NAVBAR ------------------------------ */
function Navbar({ dark, setDark }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? 'py-2' : 'py-4'}`}>
      <div className="container">
        <div className={`mx-auto flex items-center justify-between rounded-2xl px-4 md:px-6 transition-all duration-300 ${scrolled ? 'glass shadow-soft py-2.5' : 'bg-transparent py-3'}`}>
          <a href="#home" className="flex items-center gap-2 group">
            <div className="relative h-14 w-14 rounded-2xl bg-white grid place-items-center shadow-soft border border-slate-100 overflow-hidden transition-transform group-hover:scale-105">
              <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((n) => (
              <a key={n.href} href={n.href} className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors">
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="hidden md:inline-flex text-slate-700 hover:text-blue-600 hover:bg-blue-50"><Link href="/login">Login</Link></Button>
            <Button asChild className="hidden md:inline-flex bg-blue-600 hover:bg-blue-700 text-white shadow-glow rounded-xl">
              <Link href="/get-started">
                Get Started <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <button className="lg:hidden h-10 w-10 grid place-items-center rounded-lg bg-white shadow-soft" onClick={() => setOpen((o) => !o)} aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="lg:hidden mt-2 rounded-2xl glass shadow-soft p-3"
            >
              {NAV_ITEMS.map((n) => (
                <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-blue-50 rounded-lg">
                  {n.label}
                </a>
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2 mt-2 border-t border-slate-200">
                <Button asChild variant="outline" className="rounded-xl"><Link href="/login" onClick={() => setOpen(false)}>Login</Link></Button>
                <Button asChild className="bg-blue-600 hover:bg-blue-700 rounded-xl">
                  <Link href="/get-started" onClick={() => setOpen(false)}>Get Started</Link>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

/* ------------------------------ HERO ------------------------------ */
function Hero() {
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 80])
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -60])

  const sales = [
    { d: 'Mon', v: 240 }, { d: 'Tue', v: 320 }, { d: 'Wed', v: 280 },
    { d: 'Thu', v: 420 }, { d: 'Fri', v: 380 }, { d: 'Sat', v: 520 }, { d: 'Sun', v: 610 },
  ]

  return (
    <section id="home" ref={heroRef} className="relative pt-32 md:pt-36 pb-20 overflow-hidden">
      <div className="absolute inset-0 bg-radial-fade pointer-events-none" />
      <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]" />

      <div className="container relative">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left */}
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="lg:col-span-6 text-center lg:text-left">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 mb-6">
              <Sparkles className="h-3.5 w-3.5" /> India's #1 B2B Footwear Marketplace
            </motion.div>
            <motion.h1 variants={fadeUp} custom={1} className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.05]">
              India's Smart B2B<br />
              Marketplace for <span className="text-gradient">Footwear</span>
            </motion.h1>
            <motion.p variants={fadeUp} custom={2} className="mt-6 text-lg text-slate-600 max-w-xl mx-auto lg:mx-0">
              Connect directly with verified footwear manufacturers, discover thousands of wholesale products, and place bulk orders with confidence.
            </motion.p>
            <motion.div variants={fadeUp} custom={3} className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-6 rounded-xl shadow-glow text-base">
                <Link href="/get-started">
                  Explore Products <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 rounded-xl border-slate-300 hover:border-blue-600 hover:text-blue-600 text-base">
                <Link href="/get-started">
                  <Factory className="mr-2 h-4 w-4" /> Become a Manufacturer
                </Link>
              </Button>
            </motion.div>

            <motion.div variants={fadeUp} custom={4} className="mt-10 flex items-center gap-6 justify-center lg:justify-start">
              <div className="flex -space-x-3">
                {[12, 47, 68, 32].map((i) => (
                  <img key={i} src={`https://i.pravatar.cc/60?img=${i}`} alt="user" className="h-9 w-9 rounded-full ring-2 ring-white object-cover" />
                ))}
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                  <span className="text-slate-900 font-semibold text-sm ml-1">4.9/5</span>
                </div>
                <div className="text-xs text-slate-500">Trusted by 50,000+ businesses across India</div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right — Dashboard Mockup */}
          <motion.div style={{ y: y2 }} className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-xl">
              {/* Main dashboard */}
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative rounded-3xl bg-white shadow-soft border border-slate-200 p-5"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 grid place-items-center">
                      <BarChart3 className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Seller Dashboard</div>
                      <div className="text-[11px] text-slate-500">Agarwal Footwear · Verified</div>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-full text-[10px]">Live</Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { l: 'Orders', v: '1,284', c: 'text-blue-600' },
                    { l: 'Revenue', v: '\u20B912.4L', c: 'text-green-600' },
                    { l: 'Inquiries', v: '312', c: 'text-purple-600' },
                  ].map((k) => (
                    <div key={k.l} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k.l}</div>
                      <div className={`text-lg font-bold ${k.c}`}>{k.v}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-semibold text-slate-700">Weekly Sales</div>
                    <div className="text-[10px] text-green-600 font-semibold flex items-center gap-1"><TrendingUp className="h-3 w-3" /> +18.4%</div>
                  </div>
                  <div className="h-24">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sales} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2563EB" stopOpacity={0.5} />
                            <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="v" stroke="#2563EB" strokeWidth={2.5} fill="url(#g1)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Recent Retailer Inquiries</div>
                  {[
                    { n: 'Sharma Shoe Palace', c: 'Jaipur', q: '500 pairs · Sports', a: 47 },
                    { n: 'Iqbal Enterprises', c: 'Mumbai', q: '1200 pairs · Formal', a: 68 },
                  ].map((r) => (
                    <div key={r.n} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white p-2.5">
                      <div className="flex items-center gap-2">
                        <img src={`https://i.pravatar.cc/40?img=${r.a}`} className="h-7 w-7 rounded-full" alt="" />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{r.n}</div>
                          <div className="text-[10px] text-slate-500">{r.c} · {r.q}</div>
                        </div>
                      </div>
                      <Button size="sm" className="h-7 text-[10px] bg-blue-600 hover:bg-blue-700 rounded-lg">Reply</Button>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Floating card 1 - Product */}
              <motion.div
                style={{ y: y1 }}
                initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.6 }}
                className="absolute -left-6 md:-left-14 top-16 w-52 rounded-2xl bg-white shadow-soft border border-slate-200 p-3 animate-float"
              >
                <div className="aspect-square rounded-xl bg-gradient-to-br from-blue-50 to-slate-100 overflow-hidden mb-2">
                  <img src="https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=400" className="h-full w-full object-cover" alt="shoe" />
                </div>
                <div className="text-xs font-semibold text-slate-900">Sports Runner Pro</div>
                <div className="flex items-center justify-between mt-1">
                  <div className="text-[11px] text-slate-500">MOQ 50 pairs</div>
                  <div className="text-sm font-bold text-blue-600">₹689</div>
                </div>
              </motion.div>

              {/* Floating card 2 - Order Status */}
              <motion.div
                initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.65, duration: 0.6 }}
                className="absolute -right-4 md:-right-10 top-40 w-56 rounded-2xl glass shadow-soft p-3 animate-float-slow"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-8 w-8 rounded-lg bg-green-100 grid place-items-center">
                    <Truck className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Order Shipped</div>
                    <div className="text-[10px] text-slate-500">ORD-#28492</div>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-3/4 bg-gradient-to-r from-blue-600 to-green-500 rounded-full" />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 mt-1.5">
                  <span>Agra</span><span className="font-semibold text-green-600">In Transit</span><span>Jaipur</span>
                </div>
              </motion.div>

              {/* Floating card 3 - Verified */}
              <motion.div
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6 }}
                className="absolute -left-2 md:-left-8 -bottom-6 w-52 rounded-2xl bg-white shadow-soft border border-slate-200 p-3 animate-float"
              >
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-full bg-blue-600 grid place-items-center">
                    <BadgeCheck className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">GST Verified</div>
                    <div className="text-[10px] text-slate-500">2,000+ Manufacturers</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ TRUSTED BY ------------------------------ */
function StatCard({ stat, i }) {
  const { ref, val } = useCountUp(stat.value)
  return (
    <motion.div ref={ref} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp} custom={i} className="text-center">
      <div className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight">
        {stat.prefix || ''}{fmt(val)}{stat.suffix}
      </div>
      <div className="mt-1 text-sm text-slate-500 font-medium">{stat.label}</div>
    </motion.div>
  )
}
function Trusted() {
  return (
    <section className="py-16 border-y border-slate-100 bg-slate-50/50">
      <div className="container">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-semibold">Trusted by 50,000+ businesses across India</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s, i) => <StatCard key={s.label} stat={s} i={i} />)}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ WHY CHOOSE ------------------------------ */
function WhyChoose() {
  return (
    <section className="py-24">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 rounded-full mb-4">Why Choose Us</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">Built for serious footwear businesses</h2>
          <p className="mt-4 text-slate-600">Everything you need to source, sell and scale — all on one trusted platform.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp} custom={i}>
              <Card className="group h-full rounded-2xl border-slate-200 hover:border-blue-200 hover:shadow-glow transition-all duration-300 hover:-translate-y-1 bg-white">
                <CardContent className="p-6">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 grid place-items-center shadow-glow group-hover:scale-110 transition-transform">
                    <f.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    Learn more <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ WORKFLOW ------------------------------ */
function Workflow() {
  return (
    <section id="workflow" className="py-24 bg-gradient-to-b from-slate-50 to-white">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge className="bg-green-50 text-green-700 hover:bg-green-50 rounded-full mb-4">How It Works</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">Marketplace workflow, end to end</h2>
          <p className="mt-4 text-slate-600">From listing to delivery — a transparent flow that both sides love.</p>
        </div>

        <div className="relative">
          {/* Desktop timeline */}
          <div className="hidden md:block relative">
            <div className="absolute left-0 right-0 top-8 h-0.5 bg-gradient-to-r from-blue-200 via-blue-500 to-green-500" />
            <div className="grid grid-cols-7 gap-2 relative">
              {WORKFLOW.map((w, i) => (
                <motion.div key={w.label} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} custom={i} className="flex flex-col items-center text-center">
                  <div className="relative h-16 w-16 rounded-2xl bg-white border-2 border-blue-100 grid place-items-center shadow-soft z-10 group hover:border-blue-500 transition">
                    <w.icon className="h-7 w-7 text-blue-600 group-hover:scale-110 transition" />
                    <div className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold grid place-items-center">{i + 1}</div>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-slate-900">{w.label}</div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Mobile timeline */}
          <div className="md:hidden space-y-4">
            {WORKFLOW.map((w, i) => (
              <div key={w.label} className="flex items-center gap-4 relative">
                <div className="h-12 w-12 rounded-2xl bg-white border-2 border-blue-100 grid place-items-center shadow-soft shrink-0">
                  <w.icon className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-slate-500">Step {i + 1}</div>
                  <div className="text-sm font-semibold text-slate-900">{w.label}</div>
                </div>
                {i < WORKFLOW.length - 1 && <div className="absolute left-6 top-14 h-4 w-0.5 bg-blue-200" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ CATEGORIES ------------------------------ */
/* ------------------------------ BENEFITS ROW ------------------------------ */
function BenefitRow({ id, reverse, image, badge, title, subtitle, items, cta, icon: Icon }) {
  return (
    <section id={id} className="py-24">
      <div className="container">
        <div className={`grid lg:grid-cols-2 gap-12 items-center ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp} className="relative">
            <div className="relative rounded-3xl overflow-hidden aspect-[4/5] max-w-md mx-auto shadow-soft border border-slate-200">
              <img src={image} alt={title} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl glass p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-600 grid place-items-center">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-600 font-medium">{badge}</div>
                    <div className="text-sm font-bold text-slate-900">Growing 3.2x YoY</div>
                  </div>
                </div>
              </div>
            </div>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
              className="hidden md:flex absolute -top-4 -right-4 w-40 rounded-2xl bg-white shadow-soft border border-slate-200 p-3 flex-col gap-2 animate-float">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-semibold text-slate-900">Top Rated</span>
              </div>
              <div className="text-[10px] text-slate-500">98% satisfaction rate</div>
            </motion.div>
          </motion.div>

          <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp}>
            <Badge className="bg-green-50 text-green-700 hover:bg-green-50 rounded-full mb-4">{badge}</Badge>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">{title}</h2>
            <p className="mt-3 text-slate-600 max-w-lg">{subtitle}</p>
            <ul className="mt-8 grid sm:grid-cols-2 gap-3">
              {items.map((it, i) => (
                <motion.li key={it} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-green-100 grid place-items-center shrink-0">
                    <Check className="h-3.5 w-3.5 text-green-600" strokeWidth={3} />
                  </div>
                  <span className="text-sm text-slate-700 font-medium">{it}</span>
                </motion.li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-6 rounded-xl shadow-glow">
                {cta} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-6 rounded-xl">
                <PlayCircle className="mr-2 h-4 w-4" /> Watch Demo
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ DASHBOARD PREVIEW ------------------------------ */
function DashboardPreview() {
  const revenue = [
    { m: 'Jan', v: 240 }, { m: 'Feb', v: 320 }, { m: 'Mar', v: 380 },
    { m: 'Apr', v: 460 }, { m: 'May', v: 540 }, { m: 'Jun', v: 720 },
    { m: 'Jul', v: 810 }, { m: 'Aug', v: 940 },
  ]
  const bars = [
    { c: 'Sports', v: 4200 }, { c: 'Formal', v: 3100 }, { c: 'Casual', v: 5400 },
    { c: 'School', v: 1800 }, { c: 'Kids', v: 2400 }, { c: 'Safety', v: 900 },
  ]
  const orders = [
    { id: '#28492', b: 'Sharma Shoe Palace', p: 'Sports Runner Pro', q: 500, a: '\u20B93.4L', s: 'Delivered', dot: 'bg-green-500', pill: 'bg-green-100 text-green-700' },
    { id: '#28491', b: 'Iqbal Enterprises', p: 'Classic Oxford', q: 1200, a: '\u20B98.2L', s: 'In Transit', dot: 'bg-blue-500', pill: 'bg-blue-100 text-blue-700' },
    { id: '#28490', b: 'Kumar Traders', p: 'Kids Sneaker', q: 300, a: '\u20B91.8L', s: 'Processing', dot: 'bg-amber-500', pill: 'bg-amber-100 text-amber-700' },
    { id: '#28489', b: 'Fashion Feet', p: 'Ladies Flats', q: 800, a: '\u20B94.6L', s: 'Delivered', dot: 'bg-green-500', pill: 'bg-green-100 text-green-700' },
  ]
  return (
    <section className="py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 rounded-full mb-4">Live Dashboard</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">A control room for your business</h2>
          <p className="mt-4 text-slate-600">Track revenue, orders, inventory and messages — all in real time.</p>
        </div>

        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7 }}
          className="relative rounded-3xl border border-slate-200 bg-white shadow-soft overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/60">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <div className="ml-3 text-xs text-slate-500 font-mono">app.procur.in/dashboard</div>
            </div>
            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 rounded-full text-[10px]">● Live</Badge>
          </div>

          <div className="grid lg:grid-cols-12 gap-4 p-4 md:p-6">
            {/* KPIs */}
            <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { l: 'Revenue', v: '\u20B942.8L', d: '+18.4%', i: LineChart, bg: 'bg-blue-100', tx: 'text-blue-600' },
                { l: 'Orders', v: '2,948', d: '+12.1%', i: Package, bg: 'bg-green-100', tx: 'text-green-600' },
                { l: 'Inventory', v: '18.4K', d: '−3.2%', i: Boxes, bg: 'bg-amber-100', tx: 'text-amber-600' },
                { l: 'Messages', v: '312', d: '+42', i: MessageSquare, bg: 'bg-purple-100', tx: 'text-purple-600' },
              ].map((k) => (
                <div key={k.l} className="rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-soft transition">
                  <div className="flex items-center justify-between">
                    <div className={`h-9 w-9 rounded-xl grid place-items-center ${k.bg}`}>
                      <k.i className={`h-4 w-4 ${k.tx}`} />
                    </div>
                    <span className="text-[10px] font-semibold text-green-600">{k.d}</span>
                  </div>
                  <div className="mt-3 text-xl font-bold text-slate-900">{k.v}</div>
                  <div className="text-xs text-slate-500">{k.l}</div>
                </div>
              ))}
              {/* Revenue chart */}
              <div className="col-span-2 md:col-span-4 rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Revenue Trend</div>
                    <div className="text-xs text-slate-500">Last 8 months</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="text-[10px] px-2 py-1 rounded-md bg-blue-600 text-white">Monthly</button>
                    <button className="text-[10px] px-2 py-1 rounded-md text-slate-600">Weekly</button>
                  </div>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenue}>
                      <defs>
                        <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563EB" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                      <Area type="monotone" dataKey="v" stroke="#2563EB" strokeWidth={3} fill="url(#gRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="lg:col-span-4 space-y-3">
              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm font-semibold text-slate-900">Top Categories</div>
                  <Badge variant="outline" className="text-[10px]">This month</Badge>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bars}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="c" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                      <Bar dataKey="v" fill="#22C55E" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="text-sm font-semibold text-slate-900 mb-3">Top Products</div>
                {[
                  { n: 'Sports Runner Pro', s: 1240, img: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=80' },
                  { n: 'Classic Oxford', s: 980, img: 'https://images.unsplash.com/photo-1604868189265-219ba7bf7ea3?w=80' },
                  { n: 'Ladies Flats', s: 720, img: 'https://images.unsplash.com/photo-1596703263926-eb0762ee17e4?w=80' },
                ].map((p) => (
                  <div key={p.n} className="flex items-center gap-3 py-2 border-b last:border-0 border-slate-100">
                    <div className="h-10 w-10 rounded-lg overflow-hidden bg-slate-100">
                      <img src={p.img} className="h-full w-full object-cover" alt="" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-slate-900">{p.n}</div>
                      <div className="text-[10px] text-slate-500">{p.s} sold</div>
                    </div>
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  </div>
                ))}
              </div>
            </div>

            {/* Orders table */}
            <div className="lg:col-span-12 rounded-2xl border border-slate-100 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-slate-100">
                <div className="text-sm font-semibold text-slate-900">Recent Orders</div>
                <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700">View all <ArrowRight className="ml-1 h-3 w-3" /></Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Order</th>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Buyer</th>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Product</th>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Qty</th>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Amount</th>
                      <th className="text-left py-3 px-4 font-medium text-xs uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">{o.id}</td>
                        <td className="py-3 px-4 font-medium text-slate-900">{o.b}</td>
                        <td className="py-3 px-4 text-slate-600">{o.p}</td>
                        <td className="py-3 px-4 text-slate-600">{o.q}</td>
                        <td className="py-3 px-4 font-semibold text-slate-900">{o.a}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-semibold ${o.pill}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${o.dot}`} />{o.s}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------ TESTIMONIALS ------------------------------ */
function Testimonials() {
  return (
    <section className="py-24">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 rounded-full mb-4">Testimonials</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">Loved by manufacturers &amp; retailers</h2>
          <p className="mt-4 text-slate-600">Real stories from businesses growing with Procur.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <motion.div key={t.name} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp} custom={i}>
              <Card className="h-full rounded-2xl border-slate-200 hover:shadow-glow transition-all hover:-translate-y-1">
                <CardContent className="p-6">
                  <div className="flex items-center gap-1 text-amber-500 mb-4">
                    {[...Array(t.rating)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                  </div>
                  <p className="text-slate-700 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                  <div className="mt-6 flex items-center gap-3 pt-6 border-t border-slate-100">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={t.avatar} />
                      <AvatarFallback>{t.name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-semibold text-slate-900 text-sm">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.role} · {t.location}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ PRICING ------------------------------ */
function Pricing() {
  return (
    <section id="pricing" className="py-24 bg-gradient-to-b from-white to-slate-50">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 rounded-full mb-4">Pricing</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">Simple, transparent pricing</h2>
          <p className="mt-4 text-slate-600">Start for free. Upgrade only when you're ready to scale.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {PRICING.map((p, i) => (
            <motion.div key={p.name} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fadeUp} custom={i}
              className={p.highlight ? 'md:-translate-y-4' : ''}>
              <Card className={`h-full rounded-3xl relative overflow-hidden transition-all ${p.highlight ? 'border-2 border-blue-600 shadow-glow bg-gradient-to-b from-blue-50/40 to-white' : 'border-slate-200 hover:border-blue-300'}`}>
                {p.highlight && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-green-500" />
                )}
                {p.highlight && (
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-blue-600 hover:bg-blue-600 text-white rounded-full">Most Popular</Badge>
                  </div>
                )}
                <CardContent className="p-8">
                  <div className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{p.name}</div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-slate-900">{p.price}</span>
                    <span className="text-slate-500">{p.period}</span>
                  </div>
                  <ul className="mt-8 space-y-3">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <div className={`h-5 w-5 rounded-full grid place-items-center shrink-0 mt-0.5 ${p.highlight ? 'bg-blue-600' : 'bg-green-100'}`}>
                          <Check className={`h-3 w-3 ${p.highlight ? 'text-white' : 'text-green-600'}`} strokeWidth={3.5} />
                        </div>
                        <span className="text-sm text-slate-700">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button className={`mt-8 w-full h-12 rounded-xl text-base ${p.highlight ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-glow' : 'bg-slate-900 hover:bg-slate-800 text-white'}`}>
                    {p.cta} <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ FAQ ------------------------------ */
function FAQ() {
  return (
    <section id="faq" className="py-24">
      <div className="container max-w-3xl">
        <div className="text-center mb-12">
          <Badge className="bg-purple-50 text-purple-700 hover:bg-purple-50 rounded-full mb-4">FAQ</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">Frequently asked questions</h2>
          <p className="mt-4 text-slate-600">Everything you need to know about Procur.</p>
        </div>
        <Accordion type="single" collapsible className="space-y-3">
          {FAQS.map((f, i) => (
            <AccordionItem key={i} value={`item-${i}`} className="rounded-2xl border border-slate-200 bg-white px-5 data-[state=open]:shadow-soft data-[state=open]:border-blue-200">
              <AccordionTrigger className="text-left text-slate-900 font-semibold hover:no-underline py-5">{f.q}</AccordionTrigger>
              <AccordionContent className="text-slate-600 pb-5 leading-relaxed">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

/* ------------------------------ FINAL CTA ------------------------------ */
function FinalCTA() {
  return (
    <section className="py-24">
      <div className="container">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 p-8 md:p-16 text-center shadow-glow">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,197,94,0.35),transparent_50%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.15),transparent_50%)]" />
          <div className="absolute inset-0 bg-grid opacity-20" />

          <div className="relative">
            <Badge className="bg-white/15 text-white hover:bg-white/15 backdrop-blur border border-white/20 rounded-full mb-6">
              <Sparkles className="h-3 w-3 mr-1" /> Join 50,000+ businesses
            </Badge>
            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold tracking-tight text-white max-w-3xl mx-auto leading-tight">
              Start Growing Your Footwear Business Today
            </h2>
            <p className="mt-5 text-blue-100 text-lg max-w-2xl mx-auto">
              Join India's fastest-growing B2B footwear marketplace.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="group bg-white hover:bg-white text-blue-700 h-12 px-8 rounded-xl text-base font-semibold shadow-lg shadow-blue-950/20 transition-transform hover:scale-[1.02]">
                <Link href="/get-started">
                  Register Now <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="ghost"
                className="group h-12 px-8 rounded-xl text-base font-semibold bg-white/10 hover:bg-white/20 text-white hover:text-white border border-white/40 hover:border-white/70 backdrop-blur-sm transition-all"
              >
                <PhoneCall className="mr-2 h-4 w-4 transition-transform group-hover:-rotate-12" /> Book a Demo
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-blue-100 text-sm">
              <div className="flex items-center gap-2"><Check className="h-4 w-4 text-green-300" /> Free forever plan</div>
              <div className="flex items-center gap-2"><Check className="h-4 w-4 text-green-300" /> No credit card required</div>
              <div className="flex items-center gap-2"><Check className="h-4 w-4 text-green-300" /> Setup in 5 minutes</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------ FOOTER ------------------------------ */
function Footer() {
  const cols = [
    { title: 'Company', items: ['About', 'Careers', 'Blog', 'Press', 'Partners'] },
    { title: 'Product', items: ['Manufacturers', 'Retailers', 'Categories', 'API'] },
    { title: 'Support', items: ['Contact', 'Help Center', 'Community', 'Status', 'Report Issue'] },
    { title: 'Legal', items: ['Privacy Policy', 'Terms', 'GDPR', 'Security', 'Cookies'] },
  ]
  return (
    <footer id="contact" className="bg-slate-950 text-slate-300 pt-20 pb-8">
      <div className="container">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <a href="#home" className="flex items-center gap-2">
              <div className="h-14 w-14 rounded-2xl bg-white grid place-items-center border border-slate-800 overflow-hidden">
                <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
              </div>
            </a>
            <p className="mt-4 text-sm text-slate-400 max-w-sm leading-relaxed">
              India's smart B2B marketplace connecting footwear manufacturers with retailers, wholesalers and distributors.
            </p>
            <div className="mt-6 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-400"><Mail className="h-4 w-4" /> hello@procur.in</div>
              <div className="flex items-center gap-2 text-slate-400"><PhoneCall className="h-4 w-4" /> +91 800 123 4567</div>
              <div className="flex items-center gap-2 text-slate-400"><MapPin className="h-4 w-4" /> Bengaluru · Agra · Mumbai</div>
            </div>
            <div className="mt-6 flex gap-2">
              {[Linkedin, Facebook, Instagram, Youtube].map((I, i) => (
                <a key={i} href="#" className="h-9 w-9 grid place-items-center rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition">
                  <I className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8">
            {cols.map((c) => (
              <div key={c.title}>
                <div className="font-semibold text-white text-sm mb-4">{c.title}</div>
                <ul className="space-y-2.5">
                  {c.items.map((it) => (
                    <li key={it}><a href="#" className="text-sm text-slate-400 hover:text-blue-400 transition">{it}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">© {new Date().getFullYear()} · A Devottam Siddharth Product · All rights reserved.</div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-green-500" /> ISO 27001 Certified</span>
            <span className="flex items-center gap-1"><Globe className="h-3 w-3 text-blue-400" /> Made in India</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

/* ------------------------------ APP ------------------------------ */
/* ------------------------------ SERVICES (Warehouse + Procur Express) ------------------------------ */
function Services() {
  const cards = [
    {
      id: 'services-warehouse',
      href: '/warehouse',
      badge: 'New',
      icon: Warehouse,
      title: 'Procur Warehouse',
      subtitle: 'Storage + last-mile delivery, built for footwear brands.',
      body: 'Warehouse your inventory across 12+ Indian cities. Pay per SKU per day. Every location is Procur-Express-enabled — orders shipped in 30 minutes hyperlocal.',
      bullets: ['12+ live cities', 'Zero security deposit', 'Barcode-scan picking', 'Insured storage'],
      accent: 'from-blue-600 to-purple-700',
      cta: 'Book a warehouse slot',
      image: 'https://images.pexels.com/photos/10697106/pexels-photo-10697106.jpeg',
    },
    {
      id: 'services-quick-delivery',
      href: '/procur-express',
      badge: 'Live',
      icon: Rocket,
      title: 'Procur Express',
      subtitle: '30-minute B2B hyperlocal, powered by our EV fleet.',
      body: 'From warehouse to retailer’s door in under 30 minutes. Live tracking, GST-compliant invoicing, and cash-on-delivery — all built in.',
      bullets: ['30-min SLA', 'Live tracking', 'GST invoice', 'COD supported'],
      accent: 'from-emerald-500 to-teal-600',
      cta: 'Explore Procur Express',
      image: 'https://images.pexels.com/photos/4483941/pexels-photo-4483941.jpeg',
    },
  ]

  return (
    <section id="services" className="py-24 bg-gradient-to-b from-white to-slate-50">
      <div className="container">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <Badge className="bg-purple-50 text-purple-700 hover:bg-purple-50 rounded-full mb-4">Services</Badge>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">More than a marketplace</h2>
          <p className="mt-4 text-slate-600">Fulfillment infrastructure that turns your listings into 30-minute deliveries.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          {cards.map((c, i) => (
            <motion.div
              key={c.id}
              id={c.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative rounded-3xl overflow-hidden border border-slate-200 bg-white hover:shadow-2xl transition-all"
            >
              {/* Image with gradient overlay */}
              <div className="relative h-56 overflow-hidden">
                <img src={c.image} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className={`absolute inset-0 bg-gradient-to-br ${c.accent} opacity-70`} />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />
                <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur px-3 py-1.5 text-xs font-bold text-slate-900 shadow-md">
                  <c.icon className="h-4 w-4 text-blue-600" /> {c.title}
                </div>
                <div className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 backdrop-blur px-2.5 py-1 text-[10px] font-bold text-white uppercase tracking-wider shadow-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" /> {c.badge}
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-white text-lg font-bold leading-tight drop-shadow-lg">{c.subtitle}</div>
                </div>
              </div>
              {/* Body */}
              <div className="p-6">
                <p className="text-sm text-slate-600 leading-relaxed">{c.body}</p>
                <ul className="mt-4 grid grid-cols-2 gap-y-1.5 gap-x-3">
                  {c.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-1.5 text-xs text-slate-700">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Link href={c.href} className="mt-5 inline-flex items-center justify-center gap-1.5 w-full h-11 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-all group-hover:-translate-y-0.5 shadow-lg">
                  {c.cta} <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function App() {
  const [dark, setDark] = useState(false)
  const router = useRouter()
  useEffect(() => {
    if (dark) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [dark])
  // Pre-compile the onboarding route as soon as the landing page mounts so any
  // Get Started / Register Now / Explore Products click feels instant.
  useEffect(() => {
    try { router.prefetch('/get-started') } catch {}
  }, [router])

  return (
    <main className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      <Header />
      <Hero />
      <LaunchEditionSection />
      <WhyChoose />
      <Workflow />
      <CategorySection />
      <BenefitRow
        id="manufacturers"
        image="https://images.unsplash.com/photo-1716513312004-9a7ebd4a7182?w=900"
        badge="For Manufacturers"
        title="Grow your footwear business, factory to nation"
        subtitle="List unlimited products, receive verified retailer inquiries, and manage bulk orders — all from one dashboard."
        items={MANUFACTURER_BENEFITS}
        cta="Become a Seller"
        icon={Factory}
      />
      <BenefitRow
        id="retailers"
        reverse
        image="https://images.pexels.com/photos/5067483/pexels-photo-5067483.jpeg?w=900"
        badge="For Retailers"
        title="Source better. Sell more. Save margins."
        subtitle="Discover verified suppliers with factory-direct pricing. Compare, order and track — everything in one place."
        items={RETAILER_BENEFITS}
        cta="Start Buying"
        icon={Store}
      />
      <DashboardPreview />
      <Services />
      <Testimonials />
      <FAQ />
      <FinalCTA />
      <Footer />
    </main>
  )
}

export default App
