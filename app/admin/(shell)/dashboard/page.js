'use client'

/**
 * Super Admin — Live Platform Dashboard
 * -------------------------------------
 * 7 KPI cards + 4 real-time charts. Polls /api/admin/dashboard every
 * `POLL_MS` ms and animates changed values so operators can leave the page
 * open on a large screen. Manual refresh + pause toggle available.
 */
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  IndianRupee, Store, ShoppingBag, Boxes, ClipboardList, CalendarClock, Wallet,
  RefreshCw, Radio, Pause, Play, TrendingUp, Users, Activity, Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const POLL_MS = 10_000                    // refresh cadence
const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const compact  = (n) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n || 0))

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [lastAt, setLastAt] = useState(null)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0)          // re-renders "updated Xs ago"
  const abortRef = useRef(null)

  async function load() {
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController(); abortRef.current = ctrl
    try {
      const res = await fetch('/api/admin/dashboard', { credentials: 'include', signal: ctrl.signal, cache: 'no-store' })
      if (!res.ok) return
      const d = await res.json()
      if (d.ok) { setData(d.stats); setLastAt(Date.now()) }
    } catch { /* ignore aborts */ } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])
  useEffect(() => {
    if (paused) return
    const id = setInterval(load, POLL_MS)
    return () => clearInterval(id)
  }, [paused])
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const secondsAgo = lastAt ? Math.max(0, Math.floor((Date.now() - lastAt) / 1000)) : null

  if (loading || !data) return <DashboardSkeleton />

  const c = data.cards || {}
  const ch = data.charts || {}

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Platform Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Real-time snapshot across users, catalogue and orders.</p>
        </div>
        <div className="flex items-center gap-2">
          <LiveBadge live={!paused} secondsAgo={secondsAgo} tick={tick} />
          <Button variant="outline" size="sm" onClick={() => setPaused((p) => !p)}
            className="rounded-xl h-10 text-xs">
            {paused ? <><Play className="h-3.5 w-3.5 mr-1.5" /> Resume</> : <><Pause className="h-3.5 w-3.5 mr-1.5" /> Pause</>}
          </Button>
          <Button variant="outline" size="sm" onClick={load} className="rounded-xl h-10 text-xs">
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Total Revenue"        value={currency(c.totalRevenue)}       icon={IndianRupee}   tone="from-emerald-500 to-teal-600" spark={ch.gmv} />
        <KpiCard label="Active Manufacturers" value={compact(c.activeManufacturers)} icon={Store}         tone="from-blue-500 to-indigo-600"  />
        <KpiCard label="Active Retailers"     value={compact(c.activeRetailers)}     icon={ShoppingBag}   tone="from-violet-500 to-purple-600"/>
        <KpiCard label="Active Products"      value={compact(c.activeProducts)}      icon={Boxes}         tone="from-cyan-500 to-blue-500"    />
        <KpiCard label="Today’s Orders"       value={compact(c.todaysOrders)}        icon={CalendarClock} tone="from-amber-500 to-orange-500" />
        <KpiCard label="Last 7 Days Orders"   value={compact(c.weekOrders)}          icon={ClipboardList} tone="from-pink-500 to-rose-500"    />
        <KpiCard label="Lifetime Orders"      value={compact(c.lifetimeOrders)}      icon={TrendingUp}    tone="from-indigo-500 to-blue-600"  />
        <KpiCard label="Commission Earned"    value={currency(data.finance?.totalCommission || 0)} icon={Wallet} tone="from-emerald-600 to-emerald-800" />
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-4">
        <ChartCard title="GMV Growth" subtitle="Last 30 days · daily gross merchandise value" icon={TrendingUp} tone="emerald">
          <AreaChart series={ch.gmv} format={currency} strokeClass="stroke-emerald-500" fillId="areaGmv" from="#10b98155" to="#10b98100" />
        </ChartCard>
        <ChartCard title="Orders Growth" subtitle="Orders received per day" icon={Activity} tone="blue">
          <BarChart series={ch.orders} barClass="fill-blue-500" hoverClass="fill-blue-600" />
        </ChartCard>
        <ChartCard title="New Manufacturers" subtitle="Fresh sellers onboarded per day" icon={Users} tone="violet">
          <BarChart series={ch.newManufacturers} barClass="fill-violet-500" hoverClass="fill-violet-600" />
        </ChartCard>
        <ChartCard title="Revenue vs Commission" subtitle="Retailer revenue vs platform commission" icon={Award} tone="pink" legend={[
          { label: 'Retailer revenue', dot: 'bg-pink-500'   },
          { label: 'Commission',       dot: 'bg-indigo-500' },
        ]}>
          <DualLineChart series={ch.revenueVsCommission} />
        </ChartCard>
      </div>
    </div>
  )
}

/* ---------------- Live badge ---------------- */

function LiveBadge({ live, secondsAgo, tick }) {
  // 'tick' triggers re-render so the "updated Xs ago" text ticks up.
  void tick
  return (
    <div className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 h-10 text-xs font-semibold',
      live ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-100 border-slate-200 text-slate-500')}>
      <span className="relative flex h-2 w-2">
        {live && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />}
        <span className={cn('relative inline-flex rounded-full h-2 w-2', live ? 'bg-emerald-500' : 'bg-slate-400')} />
      </span>
      <Radio className="h-3.5 w-3.5" />
      {live ? 'Live' : 'Paused'}
      {secondsAgo != null && <span className="text-[10px] opacity-70">· {secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`}</span>}
    </div>
  )
}

/* ---------------- KPI card with animated value ---------------- */

function KpiCard({ label, value, icon: Icon, tone, spark }) {
  return (
    <motion.div layout className="rounded-2xl bg-white border border-slate-200 p-4 hover:shadow-lg transition group relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className={cn('h-10 w-10 rounded-xl bg-gradient-to-br grid place-items-center text-white shadow-sm shrink-0', tone)}>
          <Icon className="h-5 w-5" />
        </div>
        {Array.isArray(spark) && spark.length > 0 && <Sparkline series={spark} strokeClass="stroke-emerald-500" />}
      </div>
      <div className="mt-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <AnimatePresence mode="wait">
        <motion.div key={String(value)}
          initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="mt-0.5 text-xl md:text-2xl font-bold text-slate-900 tabular-nums">
          {value}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

/* ---------------- Sparkline (mini SVG line in card) ---------------- */

function Sparkline({ series, strokeClass = 'stroke-emerald-500' }) {
  if (!series || series.length === 0) return null
  const values = series.map((s) => Number(s.value || 0))
  const max = Math.max(1, ...values), min = Math.min(...values, 0)
  const w = 90, h = 36
  const step = w / (values.length - 1 || 1)
  const y = (v) => h - ((v - min) / (max - min || 1)) * h
  const points = values.map((v, i) => `${i * step},${y(v)}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
      <polyline points={points} className={cn('fill-none', strokeClass)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------------- Chart card wrapper ---------------- */

function ChartCard({ title, subtitle, icon: Icon, tone = 'emerald', legend, children }) {
  const tint = {
    emerald: 'text-emerald-600 bg-emerald-50',
    blue:    'text-blue-600 bg-blue-50',
    violet:  'text-violet-600 bg-violet-50',
    pink:    'text-pink-600 bg-pink-50',
  }[tone] || 'text-slate-600 bg-slate-50'
  return (
    <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="flex items-start gap-2.5">
          <div className={cn('h-9 w-9 rounded-xl grid place-items-center shrink-0', tint)}><Icon className="h-4.5 w-4.5" /></div>
          <div>
            <div className="text-sm font-bold text-slate-900">{title}</div>
            <div className="text-[11px] text-slate-500">{subtitle}</div>
          </div>
        </div>
        {legend && (
          <div className="flex items-center gap-3">
            {legend.map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1 text-[10px] text-slate-600 font-semibold">
                <span className={cn('h-2 w-2 rounded-full', l.dot)} /> {l.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </CardContent></Card>
  )
}

/* ---------------- Area chart (line + gradient fill) ---------------- */

function AreaChart({ series = [], format = (n) => n, strokeClass = 'stroke-emerald-500', fillId = 'areaGrad', from = '#10b98155', to = '#10b98100' }) {
  if (series.length === 0) return <EmptyChart />
  const values = series.map((s) => Number(s.value || 0))
  const max = Math.max(1, ...values), min = 0
  const w = 720, h = 160, pad = 4
  const step = (w - pad * 2) / (values.length - 1 || 1)
  const y = (v) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2)
  const linePts = values.map((v, i) => `${pad + i * step},${y(v)}`).join(' ')
  const areaPath = `M ${pad},${h - pad} L ${values.map((v, i) => `${pad + i * step},${y(v)}`).join(' L ')} L ${w - pad},${h - pad} Z`

  const total = values.reduce((s, v) => s + v, 0)
  const avg = total / values.length
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between text-xs">
        <div className="text-slate-500">Total <span className="font-bold text-slate-900 ml-1">{format(total)}</span></div>
        <div className="text-slate-500">Avg / day <span className="font-bold text-slate-900 ml-1">{format(Math.round(avg))}</span></div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full h-40" preserveAspectRatio="none">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${fillId})`} />
        <polyline points={linePts} className={cn('fill-none', strokeClass)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <AxisLabels series={series} />
    </div>
  )
}

/* ---------------- Bar chart ---------------- */

function BarChart({ series = [], barClass = 'fill-blue-500', hoverClass = 'fill-blue-600' }) {
  if (series.length === 0) return <EmptyChart />
  const values = series.map((s) => Number(s.value || 0))
  const max = Math.max(1, ...values)
  const w = 720, h = 160, pad = 4
  const barGap = 2
  const barW = Math.max(2, (w - pad * 2 - (values.length - 1) * barGap) / values.length)
  const total = values.reduce((s, v) => s + v, 0)
  const peak = Math.max(...values)
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between text-xs">
        <div className="text-slate-500">Total <span className="font-bold text-slate-900 ml-1">{total}</span></div>
        <div className="text-slate-500">Peak / day <span className="font-bold text-slate-900 ml-1">{peak}</span></div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full h-40" preserveAspectRatio="none">
        {values.map((v, i) => {
          const bh = ((v / max) * (h - pad * 2))
          const x = pad + i * (barW + barGap)
          const yTop = h - pad - bh
          return (
            <g key={i}>
              <rect x={x} y={yTop} width={barW} height={Math.max(0.5, bh)} rx={2} className={cn(barClass, 'hover:' + hoverClass, 'transition-colors')}>
                <title>{`${series[i].date}: ${v}`}</title>
              </rect>
            </g>
          )
        })}
      </svg>
      <AxisLabels series={series} />
    </div>
  )
}

/* ---------------- Dual-line chart (revenue vs commission) ---------------- */

function DualLineChart({ series = [] }) {
  if (series.length === 0) return <EmptyChart />
  const rev = series.map((s) => Number(s.revenue || 0))
  const com = series.map((s) => Number(s.commission || 0))
  const max = Math.max(1, ...rev, ...com)
  const w = 720, h = 160, pad = 4
  const step = (w - pad * 2) / (series.length - 1 || 1)
  const y = (v) => h - pad - (v / max) * (h - pad * 2)
  const pts = (arr) => arr.map((v, i) => `${pad + i * step},${y(v)}`).join(' ')
  const totalRev = rev.reduce((s, v) => s + v, 0)
  const totalCom = com.reduce((s, v) => s + v, 0)
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between text-xs">
        <div className="text-slate-500">Revenue <span className="font-bold text-pink-700 ml-1">{'₹' + totalRev.toLocaleString('en-IN')}</span></div>
        <div className="text-slate-500">Commission <span className="font-bold text-indigo-700 ml-1">{'₹' + totalCom.toLocaleString('en-IN')}</span></div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full h-40" preserveAspectRatio="none">
        <polyline points={pts(rev)} className="fill-none stroke-pink-500"   strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={pts(com)} className="fill-none stroke-indigo-500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <AxisLabels series={series} />
    </div>
  )
}

/* ---------------- Axis labels (first / middle / last) ---------------- */

function AxisLabels({ series }) {
  if (!series?.length) return null
  const first = series[0].date
  const mid   = series[Math.floor(series.length / 2)].date
  const last  = series[series.length - 1].date
  const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  return (
    <div className="mt-1 flex justify-between text-[10px] text-slate-400 font-mono">
      <span>{fmt(first)}</span><span>{fmt(mid)}</span><span>{fmt(last)}</span>
    </div>
  )
}

function EmptyChart() {
  return <div className="h-40 grid place-items-center text-xs text-slate-400">No data yet.</div>
}

/* ---------------- Skeleton ---------------- */

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-64 bg-slate-100 rounded-md animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />)}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />)}
      </div>
    </div>
  )
}
