'use client'
/**
 * Consistent right-side action button used for Login + Get Started.
 *
 * Variants:
 *  - ghost   : text-only, rounded-full, subtle hover.
 *  - primary : filled #2563EB (blue-600), rounded-full, elevation on hover,
 *              loading state support (spinner replaces content).
 */
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export default function NavButton({
  href, onClick, variant = 'ghost', loading = false, disabled = false,
  children, icon = null, ariaLabel, className, invert = false,
}) {
  const base = cn(
    'inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full',
    'text-sm font-semibold transition-all duration-200 outline-none',
    'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus-visible:ring-offset-white',
    'disabled:opacity-60 disabled:cursor-not-allowed',
    variant === 'primary'
      ? 'bg-[#2563EB] text-white shadow-[0_1px_2px_rgba(37,99,235,.35),0_8px_20px_-8px_rgba(37,99,235,.6)] hover:shadow-[0_2px_6px_rgba(37,99,235,.4),0_16px_32px_-10px_rgba(37,99,235,.65)] hover:-translate-y-0.5 hover:bg-[#1D4ED8]'
      : (invert
          ? 'bg-transparent text-white hover:text-white hover:bg-white/10'
          : 'bg-transparent text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'),
    className,
  )
  const content = (
    <motion.span
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      className="inline-flex items-center gap-1.5"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
        <>{children}{icon}</>
      )}
    </motion.span>
  )
  const commonProps = {
    className: base,
    'aria-label': ariaLabel,
    'aria-busy': loading || undefined,
    'aria-disabled': disabled || undefined,
    onClick,
  }
  if (href) {
    return (
      <Link href={href} {...commonProps} tabIndex={disabled ? -1 : 0}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" disabled={disabled || loading} {...commonProps}>
      {content}
    </button>
  )
}
