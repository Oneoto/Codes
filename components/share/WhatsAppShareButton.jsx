'use client'

/**
 * WhatsAppShareButton
 * -------------------
 * One-tap share to WhatsApp. Uses the universal wa.me link so it opens WhatsApp
 * on mobile and web.whatsapp.com on desktop.  Also supports native OS share on
 * mobile browsers that expose navigator.share.
 */
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const WA_GREEN = '#25D366'
const WA_GREEN_HOVER = '#128C7E'

export default function WhatsAppShareButton({
  url,
  message,
  size = 'default',      // 'sm' | 'default' | 'lg'
  variant = 'solid',     // 'solid' | 'outline' | 'ghost'
  label = 'WhatsApp',
  className = '',
  disabled = false,
}) {
  if (!url) return null
  const text = message
    ? `${message}\n\n${url}`
    : `Check out our catalogue on Procur → ${url}`
  const waHref = `https://wa.me/?text=${encodeURIComponent(text)}`

  // Try native share first on touch devices — falls back to wa.me link.
  async function handleClick(e) {
    if (disabled) { e.preventDefault(); return }
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        e.preventDefault()
        await navigator.share({ title: 'Procur storefront', text: message || 'Check out our catalogue on Procur', url })
      } catch {
        // User dismissed or unsupported → fall through to wa.me link.
        if (typeof window !== 'undefined') window.open(waHref, '_blank', 'noopener,noreferrer')
      }
    }
    // On desktop with no navigator.share, the <Link href={waHref}> handles it.
  }

  const sizing =
    size === 'sm' ? 'h-8 px-3 text-xs rounded-lg' :
    size === 'lg' ? 'h-12 px-6 text-sm rounded-xl' :
                    'h-10 px-4 text-sm rounded-xl'

  const colour = variant === 'outline'
    ? { className: 'border border-[color:var(--wa)] text-[color:var(--wa)] bg-white hover:bg-emerald-50', style: { '--wa': WA_GREEN } }
    : variant === 'ghost'
    ? { className: 'text-[color:var(--wa)] hover:bg-emerald-50', style: { '--wa': WA_GREEN } }
    : { className: 'bg-[color:var(--wa)] hover:bg-[color:var(--wa-h)] text-white shadow-sm', style: { '--wa': WA_GREEN, '--wa-h': WA_GREEN_HOVER } }

  return (
    <Button asChild disabled={disabled} className={cn(sizing, 'font-semibold inline-flex items-center gap-2 disabled:opacity-50', colour.className, className)}>
      <Link href={waHref} target="_blank" rel="noopener noreferrer" onClick={handleClick} style={colour.style}>
        {/* WhatsApp glyph as an inline SVG so we never depend on an image asset. */}
        <svg viewBox="0 0 32 32" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.29-.832-2.55-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.29v.114c-.015.99.472 1.977 1.017 2.78 1.23 1.82 2.506 3.41 4.554 4.34.616.287 2.035.845 2.722.845.702 0 2.16-.63 2.462-1.319.157-.357.157-.673.115-1.06-.048-.084-.194-.13-.383-.216zM16.462 4C10.34 4 5.323 8.94 5.323 15.11c0 1.968.516 3.902 1.475 5.62L4 28l7.36-2.34a11.014 11.014 0 0 0 5.102 1.284h.007c6.111 0 11.128-4.94 11.128-11.108 0-2.96-1.196-5.76-3.298-7.859-2.101-2.093-4.9-3.24-7.837-3.24zm0 20.16H16.457a9.15 9.15 0 0 1-4.66-1.276l-.335-.2-3.463 1.106 1.135-3.36-.216-.353a9.11 9.11 0 0 1-1.4-4.865c0-5.083 4.146-9.207 9.213-9.207a9.058 9.058 0 0 1 6.552 2.712 9.14 9.14 0 0 1 2.712 6.502c0 5.083-4.146 9.207-9.213 9.207z"/>
        </svg>
        {label}
      </Link>
    </Button>
  )
}
