'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import SectionHeader from '@/components/section-header'
import CategoryCard from '@/components/category-card'
import { CATEGORIES } from '@/lib/data/categories'

/**
 * Premium “Top Footwear Categories” showcase.
 * Grid: 5 cols desktop · 3 cols tablet · 2 cols mobile, 24px gap.
 */
export default function CategorySection() {
  return (
    <section id="categories" className="py-24 md:py-28 bg-white">
      <div className="container">
        <SectionHeader
          badge="Explore"
          title="Top Footwear Categories"
          subtitle="Explore our wide range of footwear categories and find the perfect wholesale products for your business."
          className="mb-14 md:mb-16"
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {CATEGORIES.map((c, i) => (
            <CategoryCard key={c.slug} category={c} index={i} href={`/categories/${c.slug}`} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-14 flex justify-center"
        >
          <Link
            href="/retailer/explore"
            className="group inline-flex items-center gap-2 px-6 h-12 rounded-full border-2 border-slate-300 text-slate-800 font-semibold text-sm hover:bg-blue-600 hover:border-blue-600 hover:text-white transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
          >
            View All Categories
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
