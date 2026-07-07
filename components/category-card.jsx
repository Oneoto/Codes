'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

/**
 * Premium B2B category card.
 * - 4:3 aspect ratio image with lazy-loaded next/image and hover zoom.
 * - Floating circular icon overlapping the image bottom-left.
 * - Card lifts 8px, shadow grows, image scales 1.08 on hover.
 * - Explore arrow slides right on hover.
 */
export default function CategoryCard({ category, index = 0, href = '#' }) {
  const Icon = category.icon
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -8 }}
      className="group"
    >
      <Link
        href={href}
        aria-label={`Explore ${category.name}`}
        className="block relative overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm hover:shadow-xl transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
      >
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
          <Image
            src={category.image}
            alt={category.name}
            fill
            sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
            loading="lazy"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.08]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Floating icon */}
          <motion.div
            initial={false}
            whileHover={{ rotate: 8 }}
            className={`absolute left-4 -bottom-5 h-11 w-11 rounded-full bg-gradient-to-br ${category.accent} shadow-lg grid place-items-center ring-4 ring-white group-hover:rotate-6 transition-transform duration-300`}
          >
            <Icon className="h-5 w-5 text-white" strokeWidth={2.2} />
          </motion.div>
        </div>

        {/* Body */}
        <div className="p-5 pt-8">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 text-base leading-tight truncate">{category.name}</h3>
              <p className="text-xs text-slate-500 mt-1 truncate">{category.description}</p>
            </div>
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600">
            Explore
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
