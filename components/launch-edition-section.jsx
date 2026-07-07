'use client'

import { motion } from 'framer-motion'
import { Rocket, Factory, ShoppingBag, Sparkles, Users, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

/* ------------------------------ DATA ------------------------------ */
const LAUNCH_FEATURES = [
  {
    icon: Factory,
    title: 'Early Manufacturer Access',
    description: 'Be among the first verified manufacturers and gain priority visibility across the marketplace.',
    accent: 'from-blue-500 to-indigo-500',
  },
  {
    icon: ShoppingBag,
    title: 'Early Retailer Access',
    description: 'Discover trusted suppliers before everyone else and build long-term sourcing relationships.',
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    icon: Sparkles,
    title: 'Exclusive Launch Benefits',
    description: 'Receive priority onboarding, premium support, and early access to upcoming marketplace features.',
    accent: 'from-violet-500 to-purple-500',
  },
  {
    icon: Users,
    title: 'Help Shape the Platform',
    description: 'Your feedback will directly influence new features, workflows, and future product improvements.',
    accent: 'from-amber-500 to-orange-500',
  },
]

/* ------------------------------ ATOMS ------------------------------ */
export function LaunchFeatureCard({ feature, index = 0 }) {
  const Icon = feature.icon
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -8, scale: 1.02 }}
      className="group relative rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-xl transition-shadow duration-300"
    >
      <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${feature.accent} grid place-items-center shadow-lg shadow-blue-600/10`}>
        <Icon className="h-6 w-6 text-white" strokeWidth={2} />
      </div>
      <h3 className="mt-5 text-base font-semibold text-slate-900 dark:text-slate-50">{feature.title}</h3>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{feature.description}</p>
    </motion.div>
  )
}

export function LaunchCTA() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl p-8 md:p-10 mt-14 shadow-xl"
    >
      {/* Animated gradient background */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(120deg, #1D4ED8 0%, #2563EB 40%, #3B82F6 70%, #1E40AF 100%)',
          backgroundSize: '200% 200%',
        }}
        animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.15),transparent_50%),radial-gradient(circle_at_80%_80%,rgba(34,197,94,0.18),transparent_55%)]" />

      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur border border-white/25 px-3 py-1 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5" />
            Limited Early Access
          </div>
          <p className="mt-3 text-white text-lg md:text-xl leading-snug max-w-2xl">
            Founding members receive <span className="font-semibold">exclusive launch benefits</span> and priority onboarding support.
          </p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }} className="shrink-0">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-white hover:bg-blue-50 text-blue-700 font-semibold h-12 px-7 shadow-lg shadow-blue-900/20"
          >
            <a href="/get-started" aria-label="Apply for early access">
              Apply for Early Access <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </motion.div>
      </div>
    </motion.div>
  )
}

/* ------------------------------ SECTION ------------------------------ */
export default function LaunchEditionSection() {
  return (
    <section
      id="launch"
      className="relative py-24 md:py-28 bg-white dark:bg-slate-950 overflow-hidden"
      aria-labelledby="launch-heading"
    >
      {/* Background flourish */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 [background:radial-gradient(1000px_500px_at_50%_-10%,rgba(37,99,235,0.14),transparent_60%),radial-gradient(600px_300px_at_90%_20%,rgba(34,197,94,0.10),transparent_60%)]" />
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-10 left-[8%] h-40 w-40 rounded-full bg-blue-200/30 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 18, 0], x: [0, -10, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-24 right-[6%] h-52 w-52 rounded-full bg-emerald-200/25 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-20 left-[35%] h-32 w-32 rounded-full bg-indigo-200/30 blur-3xl"
        />
      </div>

      <div className="container relative">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            whileHover={{ y: -2 }}
          >
            <Badge className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-50 font-medium px-3 py-1.5 shadow-sm border border-blue-100">
              <Rocket className="h-3.5 w-3.5" />
              <span className="tracking-wide">LAUNCH EDITION</span>
            </Badge>
          </motion.div>

          <motion.h2
            id="launch-heading"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="mt-5 text-3xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Become a Founding Member
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mt-4 text-slate-600 dark:text-slate-400 mx-auto"
            style={{ maxWidth: 700 }}
          >
            Join us at the beginning of India&apos;s next-generation B2B footwear marketplace.
            Help shape the platform, connect directly with manufacturers and retailers, and
            unlock exclusive launch benefits available only to early members.
          </motion.p>
        </div>

        {/* Feature cards */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {LAUNCH_FEATURES.map((f, i) => (
            <LaunchFeatureCard key={f.title} feature={f} index={i} />
          ))}
        </div>

        {/* Highlight CTA banner */}
        <LaunchCTA />

        {/* Bottom note */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400"
        >
          No registration fees during the launch phase. Limited founding member spots available.
        </motion.p>
      </div>
    </section>
  )
}
