'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Warehouse, Rocket, Package, ShieldCheck } from 'lucide-react'
import SectionHeader from '@/components/section-header'

/**
 * Services section — sits directly under Top Categories on the landing
 * page.  Advertises Procur's operational value-adds beyond the pure
 * marketplace: fulfilment (Warehouse) and last-mile (Procur Express).
 */

const SERVICES = [
  {
    slug: 'warehouse',
    href: '/warehouse',
    name: 'Warehouse',
    tagline: 'Store, pick, pack, ship — for you',
    description:
      'Store your inventory in our fulfilment centres. We handle pick, pack, GST invoicing and dispatch so you never miss an order.',
    icon: Warehouse,
    accent: 'from-blue-600 to-indigo-600',
    chips: ['Zero setup fees', 'PAN-India', 'Insurance covered'],
    stats: [
      { label: 'Live SKUs',      value: 'Up to 10k' },
      { label: 'Dispatch SLA',   value: '< 24 hrs'  },
    ],
  },
  {
    slug: 'procur-express',
    href: '/procur-express',
    name: 'Procur Express',
    tagline: '30-minute hyperlocal B2B delivery',
    description:
      'On-demand EV-powered delivery of ready-stock footwear between local wholesalers and retailers. No dead inventory.',
    icon: Rocket,
    accent: 'from-emerald-600 to-teal-600',
    chips: ['30-min delivery', 'EV-powered', 'Insured pickup'],
    stats: [
      { label: 'Avg delivery',   value: '~30 min'  },
      { label: 'Coverage',       value: '6 cities' },
    ],
  },
]

export default function ServicesSection() {
  return (
    <section id="services" className="py-20 bg-gradient-to-b from-white via-slate-50/60 to-white">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader
          eyebrow="Beyond the Marketplace"
          title="Services built for footwear businesses"
          subtitle="Fulfilment and last-mile services designed for wholesale sellers and retailers — so you focus on selling, we handle the ops."
        />

        <div className="mt-14 grid md:grid-cols-2 gap-6">
          {SERVICES.map((s, i) => (
            <motion.div
              key={s.slug}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="group relative rounded-3xl border border-slate-200 bg-white p-8 hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden"
            >
              {/* soft accent halo */}
              <div className={`absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-to-br ${s.accent} opacity-10 blur-3xl pointer-events-none`} />

              <div className={`h-14 w-14 rounded-2xl grid place-items-center text-white bg-gradient-to-br ${s.accent} shadow-md`}>
                <s.icon className="h-6 w-6" />
              </div>

              <div className="mt-5 flex items-baseline gap-2 flex-wrap">
                <h3 className="text-2xl font-bold tracking-tight text-slate-900">{s.name}</h3>
                <span className="text-xs font-semibold text-slate-500">·  {s.tagline}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.description}</p>

              {/* chips */}
              <div className="mt-4 flex flex-wrap gap-2">
                {s.chips.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold px-2.5 py-1">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" /> {c}
                  </span>
                ))}
              </div>

              {/* stats */}
              <div className="mt-6 grid grid-cols-2 gap-3">
                {s.stats.map((st) => (
                  <div key={st.label} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">{st.label}</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">{st.value}</div>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  href={s.href}
                  className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
                >
                  Learn more
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
