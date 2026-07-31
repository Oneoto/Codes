'use client'

/**
 * StorefrontBrandingPanel
 * -----------------------
 * Lets manufacturers customise their public /store/{slug} landing:
 *   • Custom slug (with `procur.store/store/` prefix + live validation)
 *   • Tagline (short one-liner)
 *   • About / description (multiline)
 *   • Logo upload
 *   • Cover banner upload
 * All fields are optional. Slug conflicts and reserved words return
 * inline errors from the server. Uses /api/uploads for R2 image uploads.
 */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Store, Save, Loader2, CheckCircle2, AlertCircle, Copy, ExternalLink,
  Upload, ImageIcon, X, Sparkles, QrCode,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import WhatsAppShareButton from '@/components/share/WhatsAppShareButton'

export default function StorefrontBrandingPanel() {
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [uploading, setUploading] = useState({ logo: false, cover: false })
  const [flash, setFlash]         = useState({ type: '', msg: '' })
  const [slugTaken, setSlugTaken] = useState(null)   // error message from server
  const [copied, setCopied]       = useState(false)

  const [slug,    setSlug]     = useState('')
  const [tagline, setTagline]  = useState('')
  const [about,   setAbout]    = useState('')
  const [logoUrl, setLogoUrl]  = useState(null)
  const [coverUrl,setCoverUrl] = useState(null)
  const [initial, setInitial]  = useState(null)     // remembers loaded state so we know if "dirty"

  const logoInput  = useRef(null)
  const coverInput = useRef(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const r = await fetch('/api/seller/storefront', { credentials: 'include' })
        const d = await r.json()
        if (!alive || !r.ok || !d.ok) return
        setSlug(d.slug || '')
        setTagline(d.branding?.tagline || '')
        setAbout(d.branding?.about || '')
        setLogoUrl(d.branding?.logoUrl || null)
        setCoverUrl(d.branding?.coverUrl || null)
        setInitial({
          slug: d.slug || '',
          tagline: d.branding?.tagline || '',
          about: d.branding?.about || '',
          logoUrl: d.branding?.logoUrl || null,
          coverUrl: d.branding?.coverUrl || null,
        })
      } catch {}
      finally { if (alive) setLoading(false) }
    })()
    return () => { alive = false }
  }, [])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const publicUrl = slug ? `${origin}/store/${slug}` : ''
  const dirty = initial && (
    slug     !== initial.slug ||
    tagline  !== initial.tagline ||
    about    !== initial.about ||
    logoUrl  !== initial.logoUrl ||
    coverUrl !== initial.coverUrl
  )

  // Client-side quick sanitisation to preview what the server will save.
  function normaliseSlug(v) {
    return String(v || '').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
  }

  async function uploadFile(kind /* 'logo' | 'cover' */, file) {
    if (!file) return
    setUploading((u) => ({ ...u, [kind]: true }))
    setFlash({ type: '', msg: '' })
    try {
      const fd = new FormData()
      fd.append('files', file)
      fd.append('prefix', `storefront/${kind}`)
      fd.append('kind', 'image')
      const r = await fetch('/api/uploads', { method: 'POST', credentials: 'include', body: fd })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Upload failed.')
      const url = d.files?.[0]?.url
      if (!url) throw new Error('Upload returned no URL.')
      if (kind === 'logo') setLogoUrl(url); else setCoverUrl(url)
    } catch (e) {
      setFlash({ type: 'error', msg: e.message })
    } finally {
      setUploading((u) => ({ ...u, [kind]: false }))
    }
  }

  async function save(e) {
    e?.preventDefault?.()
    setSaving(true); setFlash({ type: '', msg: '' }); setSlugTaken(null)
    try {
      const payload = {
        slug: normaliseSlug(slug),
        tagline: tagline.trim(),
        about:   about.trim(),
        logoUrl:  logoUrl  || null,
        coverUrl: coverUrl || null,
      }
      const r = await fetch('/api/seller/storefront', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await r.json()
      if (!r.ok || !d.ok) {
        if (r.status === 409) setSlugTaken(d.error)
        setFlash({ type: 'error', msg: d.error || 'Could not save.' })
        return
      }
      setSlug(d.slug || '')
      setTagline(d.branding?.tagline || '')
      setAbout(d.branding?.about || '')
      setLogoUrl(d.branding?.logoUrl || null)
      setCoverUrl(d.branding?.coverUrl || null)
      setInitial({
        slug: d.slug || '', tagline: d.branding?.tagline || '', about: d.branding?.about || '',
        logoUrl: d.branding?.logoUrl || null, coverUrl: d.branding?.coverUrl || null,
      })
      setFlash({ type: 'success', msg: 'Storefront updated.' })
    } catch {
      setFlash({ type: 'error', msg: 'Network error.' })
    } finally { setSaving(false) }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const slugNormalised = normaliseSlug(slug)
  const slugValid = slugNormalised.length >= 3 && slugNormalised.length <= 60

  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Store className="h-4 w-4 text-emerald-600" /> Storefront Branding
              <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-700 bg-emerald-100 rounded-full px-2 py-0.5 inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> New
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Personalise your public /store/… page — pick a custom URL and add branding.</p>
          </div>
          {publicUrl && (
            <div className="flex items-center gap-2 shrink-0">
              <WhatsAppShareButton
                url={publicUrl}
                message={`Check out ${slug ? '' : 'our '}catalogue on Procur — verified B2B pricing, GST-invoiced delivery.`}
                label="Share"
                size="sm"
                className="h-9 hidden md:inline-flex"
              />
              <Button asChild variant="outline" className="rounded-xl h-9 hidden md:inline-flex">
                <Link href="/seller/storefront/poster" target="_blank" rel="noopener noreferrer">
                  <QrCode className="h-4 w-4 mr-2" /> QR Poster
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-xl h-9 hidden md:inline-flex">
                <Link href={publicUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" /> Preview
                </Link>
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            <div className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        ) : (
          <form onSubmit={save} className="mt-5 space-y-5">
            {/* Cover banner uploader */}
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-700">Cover Banner</div>
              <div className="relative aspect-[4/1] w-full rounded-2xl border-2 border-dashed border-slate-200 overflow-hidden bg-slate-50 group">
                {coverUrl ? (
                  <>
                    <Image src={coverUrl} alt="Cover" fill sizes="800px" className="object-cover" />
                    <button type="button" onClick={() => setCoverUrl(null)}
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 hover:bg-white border border-slate-200 grid place-items-center text-slate-700 shadow-sm">
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => coverInput.current?.click()}
                    className="h-full w-full grid place-items-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition">
                    {uploading.cover ? (
                      <div className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</div>
                    ) : (
                      <div className="text-center">
                        <ImageIcon className="h-6 w-6 mx-auto text-slate-400" />
                        <div className="mt-1 text-sm font-semibold">Upload cover banner</div>
                        <div className="text-[11px] text-slate-500">Recommended 1600×400px · JPG/PNG · Max 8 MB</div>
                      </div>
                    )}
                  </button>
                )}
              </div>
              <input ref={coverInput} type="file" accept="image/*" className="hidden"
                onChange={(e) => uploadFile('cover', e.target.files?.[0])} />
              {coverUrl && (
                <div className="mt-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => coverInput.current?.click()}
                    className="rounded-lg h-8 text-xs" disabled={uploading.cover}>
                    {uploading.cover ? <><Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> Uploading…</> : <><Upload className="h-3 w-3 mr-1.5" /> Replace</>}
                  </Button>
                </div>
              )}
            </div>

            {/* Logo + Slug row */}
            <div className="grid md:grid-cols-[1fr,2fr] gap-4">
              {/* Logo uploader */}
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-700">Logo</div>
                <div className="h-32 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 grid place-items-center overflow-hidden relative">
                  {logoUrl ? (
                    <>
                      <Image src={logoUrl} alt="Logo" fill sizes="200px" className="object-contain p-3" />
                      <button type="button" onClick={() => setLogoUrl(null)}
                        className="absolute top-2 right-2 h-7 w-7 rounded-full bg-white/95 hover:bg-white border border-slate-200 grid place-items-center text-slate-700 shadow-sm">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => logoInput.current?.click()}
                      className="h-full w-full grid place-items-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition text-center px-3">
                      {uploading.logo ? (
                        <div className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</div>
                      ) : (
                        <div>
                          <ImageIcon className="h-5 w-5 mx-auto text-slate-400" />
                          <div className="mt-1 text-xs font-semibold">Upload logo</div>
                          <div className="text-[10px] text-slate-500">Square PNG · Max 8 MB</div>
                        </div>
                      )}
                    </button>
                  )}
                </div>
                <input ref={logoInput} type="file" accept="image/*" className="hidden"
                  onChange={(e) => uploadFile('logo', e.target.files?.[0])} />
              </div>

              {/* Slug field */}
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-700">Storefront URL</div>
                <div className={cn(
                  'flex items-stretch rounded-xl border overflow-hidden transition',
                  slugTaken ? 'border-red-300 focus-within:ring-4 focus-within:ring-red-100'
                            : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100',
                )}>
                  <span className="grid place-items-center px-3 bg-slate-50 border-r border-slate-200 text-xs md:text-sm font-mono text-slate-500 shrink-0">
                    procur.store/store/
                  </span>
                  <input value={slug}
                    onChange={(e) => { setSlug(normaliseSlug(e.target.value)); setSlugTaken(null) }}
                    placeholder="my-brand"
                    className="flex-1 h-11 px-3 outline-none text-sm bg-white font-mono" />
                </div>
                <div className="mt-1.5 flex items-start gap-1 min-h-[16px]">
                  {slugTaken ? (
                    <div className="text-[11px] text-red-600 inline-flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> {slugTaken}
                    </div>
                  ) : !slugValid && slug ? (
                    <div className="text-[11px] text-amber-600 inline-flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Slug must be 3–60 characters (a–z, 0–9, dashes).
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500">Only lowercase letters, digits, and dashes. Example: <span className="font-mono">nike-india</span></div>
                  )}
                </div>
                {publicUrl && slugValid && !slugTaken && (
                  <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex items-center gap-2 text-xs">
                    <span className="font-mono text-emerald-800 truncate flex-1">{publicUrl}</span>
                    <button type="button" onClick={copyLink}
                      className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-emerald-700 hover:bg-emerald-100 shrink-0 font-semibold">
                      {copied ? <><CheckCircle2 className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Tagline */}
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>Tagline</span>
                <span className="text-[10px] text-slate-400 font-normal">{tagline.length}/140</span>
              </div>
              <input value={tagline} maxLength={140}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. India's most-loved footwear factory — verified since 2010."
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition" />
              <div className="mt-1 text-[11px] text-slate-500">Shown right under your business name on the storefront hero.</div>
            </div>

            {/* About */}
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>About Your Business</span>
                <span className="text-[10px] text-slate-400 font-normal">{about.length}/2000</span>
              </div>
              <textarea value={about} maxLength={2000} rows={5}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Share your story, factory location, specialities, certifications, and why retailers should partner with you."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition resize-y" />
            </div>

            {/* Action row */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="min-h-[24px]">
                {flash.msg && (
                  <div className={cn('inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs',
                    flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
                    {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    {flash.msg}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {publicUrl && (
                  <>
                    <WhatsAppShareButton
                      url={publicUrl}
                      message="Check out our catalogue on Procur — verified B2B pricing, GST-invoiced delivery."
                      label="Share"
                      size="default"
                      className="md:hidden"
                    />
                    <Button type="button" asChild variant="outline" className="rounded-xl h-11 md:hidden">
                      <Link href={publicUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" /> Preview
                      </Link>
                    </Button>
                  </>
                )}
                <Button type="submit"
                  disabled={saving || !dirty || !slugValid}
                  className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
                  {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</> : <><Save className="h-4 w-4 mr-2" /> Save Storefront</>}
                </Button>
              </div>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
