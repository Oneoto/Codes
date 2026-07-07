'use client'

import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'

/**
 * Reusable centred section header with a pill badge, title and subtitle.
 * Animates in on scroll.
 */
export default function SectionHeader({ badge, title, subtitle, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`text-center max-w-2xl mx-auto ${className}`}
    >
      {badge ? (
        <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 rounded-full mb-4 uppercase tracking-widest text-[10px] font-semibold px-3 py-1">
          {badge}
        </Badge>
      ) : null}
      <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900">{title}</h2>
      {subtitle ? <p className="mt-4 text-slate-600">{subtitle}</p> : null}
    </motion.div>
  )
}
