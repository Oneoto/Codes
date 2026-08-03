'use client'

/**
 * BlogShareRow — tiny client widget for share buttons.
 * ----------------------------------------------------
 * Handles WhatsApp / X (Twitter) / LinkedIn / native share / copy link.
 * Kept as a leaf client component so the rest of the article can stay server-
 * rendered for zero-JS reading.
 */
import { useEffect, useState } from 'react'
import { Copy, CheckCircle2, MessageCircle, Twitter, Linkedin, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function BlogShareRow({ title, url = '' }) {
  const [href, setHref] = useState(url)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    // The public URL is only knowable after mount — SSR renders the fallback.
    if (typeof window !== 'undefined') setHref(window.location.href)
  }, [])

  const encTitle = encodeURIComponent(title || '')
  const encHref  = encodeURIComponent(href || '')
  const waHref   = `https://wa.me/?text=${encTitle}%20—%20${encHref}`
  const twHref   = `https://twitter.com/intent/tweet?text=${encTitle}&url=${encHref}`
  const lnHref   = `https://www.linkedin.com/sharing/share-offsite/?url=${encHref}`

  async function doCopy() {
    try {
      await navigator.clipboard.writeText(href)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function doNative() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share({ title, url: href }) } catch {}
    } else { doCopy() }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest mr-1">Share</span>
      <Button asChild variant="outline" size="sm" className="rounded-full h-9 text-slate-700">
        <a href={waHref} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> WhatsApp</a>
      </Button>
      <Button asChild variant="outline" size="sm" className="rounded-full h-9 text-slate-700">
        <a href={twHref} target="_blank" rel="noopener noreferrer"><Twitter className="h-3.5 w-3.5 mr-1.5 text-sky-500" /> X</a>
      </Button>
      <Button asChild variant="outline" size="sm" className="rounded-full h-9 text-slate-700 hidden sm:inline-flex">
        <a href={lnHref} target="_blank" rel="noopener noreferrer"><Linkedin className="h-3.5 w-3.5 mr-1.5 text-blue-600" /> LinkedIn</a>
      </Button>
      <Button variant="outline" size="sm" className="rounded-full h-9 text-slate-700" onClick={doCopy}>
        {copied ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> Copied!</> : <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy link</>}
      </Button>
      <Button variant="outline" size="sm" className="rounded-full h-9 text-slate-700 sm:hidden" onClick={doNative}>
        <Share2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}
