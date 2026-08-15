'use client'

/**
 * /admin/offers — SUPER ADMIN ONLY console for the /offers landing page.
 * Manage: enable toggle, hero + 2 small banners (R2 upload + category link),
 * curated product list with manual offer prices.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Loader2, Upload, Trash2, Search, Plus, ExternalLink, Save,
  ImageIcon, BadgePercent, AlertCircle, CheckCircle2, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CATEGORIES } from '@/lib/data/categories'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const EMPTY = {
  enabled: false,
  title: '',
  subtitle: '',
  endsAt: '',
  heroBanner: { image: '', categorySlug: '' },
  smallBanners: [{ image: '', categorySlug: '' }, { image: '', categorySlug: '' }],
  products: [],
}

// ISO ⇄ <input type="datetime-local"> (local timezone) helpers
function isoToLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d)) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function localInputToIso(v) {
  if (!v) return ''
  const d = new Date(v)
  return isNaN(d) ? '' : d.toISOString()
}

function imgOf(x) {
  if (!x) return null
  if (typeof x === 'string') return x
  return x.url || null
}

/* ---------------- banner editor card ---------------- */
function BannerEditor({ label, hint, banner, onChange }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')

  async function upload(file) {
    if (!file) return
    setErr(''); setUploading(true)
    try {
      const fd = new FormData()
      fd.append('files', file)
      fd.append('prefix', 'offers/banners')
      const res = await fetch('/api/uploads', { method: 'POST', credentials: 'include', body: fd })
      const d = await res.json()
      if (!res.ok || !d.ok) { setErr(d.error || 'Upload failed.'); return }
      onChange({ ...banner, image: d.files?.[0]?.url || '' })
    } catch {
      setErr('Network error during upload.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-900">{label}</div>
          {hint ? <div className="text-[11px] text-slate-500">{hint}</div> : null}
        </div>
        {banner.image ? (
          <button type="button" onClick={() => onChange({ ...banner, image: '' })} className="text-xs text-red-600 font-semibold hover:underline inline-flex items-center gap-1">
            <X className="h-3 w-3" /> Remove
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          'relative rounded-xl border-2 border-dashed overflow-hidden bg-slate-50 grid place-items-center cursor-pointer hover:border-blue-400 transition',
          banner.image ? 'border-transparent' : 'border-slate-300',
        )}
        style={{ minHeight: 120 }}
        onClick={() => !uploading && fileRef.current?.click()}
      >
        {banner.image ? (
          <img src={banner.image} alt={label} className="w-full h-auto object-cover" />
        ) : (
          <div className="text-center py-6 text-slate-400">
            <ImageIcon className="h-8 w-8 mx-auto" />
            <div className="mt-1 text-xs font-semibold">Click to upload banner image</div>
            <div className="text-[10px]">JPG / PNG / WEBP · max 8 MB</div>
          </div>
        )}
        {uploading ? (
          <div className="absolute inset-0 bg-white/70 grid place-items-center">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        ) : null}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      {err ? <div className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {err}</div> : null}

      <label className="block">
        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">Links to category (on click)</div>
        <select
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          value={banner.categorySlug || ''}
          onChange={(e) => onChange({ ...banner, categorySlug: e.target.value })}
        >
          <option value="">No link (graphic only)</option>
          {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </label>
    </div>
  )
}

/* ---------------- product picker ---------------- */
function ProductPicker({ selectedSkus, onAdd }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!q.trim()) { setResults([]); return }
    const t = setTimeout(async () => {
      setBusy(true)
      try {
        const res = await fetch('/api/admin/products?q=' + encodeURIComponent(q.trim()), { credentials: 'include' })
        const d = await res.json()
        setResults((d.products || []).slice(0, 12))
        setOpen(true)
      } catch { /* silent */ } finally { setBusy(false) }
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="relative">
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          placeholder="Search products by name, SKU or seller…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
        />
        {busy ? <Loader2 className="h-4 w-4 animate-spin text-blue-500 absolute right-3 top-1/2 -translate-y-1/2" /> : null}
      </div>
      {open && results.length > 0 ? (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-lg max-h-80 overflow-auto">
          {results.map((p) => {
            const already = selectedSkus.has(p.sku)
            return (
              <button
                key={p.id || p.sku}
                type="button"
                disabled={already}
                onClick={() => { onAdd(p); setOpen(false); setQ('') }}
                className={cn('w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50 disabled:opacity-40', already && 'cursor-not-allowed')}
              >
                <div className="h-10 w-10 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                  {imgOf(p.images?.[0]) ? <img src={imgOf(p.images[0])} alt="" className="w-full h-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                  <div className="text-[11px] text-slate-500">{p.sku} · Retail {currency(p.retailerPrice)}/pair{p.pairsPerCarton ? ` · ${p.pairsPerCarton} pairs/carton` : ''}</div>
                </div>
                {already ? <span className="text-[10px] font-bold text-slate-400 shrink-0">ADDED</span> : <Plus className="h-4 w-4 text-blue-600 shrink-0" />}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/* ---------------- main page ---------------- */
export default function AdminOffersPage() {
  const [cfg, setCfg] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState(null) // { type, msg }
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/offers-page', { credentials: 'include' })
        const d = await res.json()
        if (!d.ok) { setForbidden(true); return }
        let products = Array.isArray(d.config.products) ? d.config.products : []
        // Hydrate display metadata (name / image / retail price) for the
        // already-saved SKUs — the config itself stores only sku+offerPrice.
        if (products.length > 0) {
          try {
            const pr = await fetch('/api/admin/products', { credentials: 'include' })
            const pd = await pr.json()
            const bySku = new Map((pd.products || []).map((p) => [p.sku, p]))
            products = products.map((p) => {
              const m = bySku.get(p.sku)
              return {
                ...p,
                _name: m?.name || p.sku,
                _image: imgOf(m?.images?.[0]),
                _retailerPrice: m?.retailerPrice,
                _pairsPerCarton: m?.pairsPerCarton,
              }
            })
          } catch { /* metadata is cosmetic — ignore */ }
        }
        setCfg({
          ...EMPTY, ...d.config, products,
          endsAt: isoToLocalInput(d.config.endsAt),
          smallBanners: [
            d.config.smallBanners?.[0] || { image: '', categorySlug: '' },
            d.config.smallBanners?.[1] || { image: '', categorySlug: '' },
          ],
        })
      } catch {
        setForbidden(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const selectedSkus = useMemo(() => new Set(cfg.products.map((p) => p.sku)), [cfg.products])

  function addProduct(p) {
    setCfg((c) => ({
      ...c,
      products: [...c.products, {
        sku: p.sku,
        offerPrice: '',
        // display-only metadata (not persisted by the API)
        _name: p.name,
        _image: imgOf(p.images?.[0]),
        _retailerPrice: p.retailerPrice,
        _pairsPerCarton: p.pairsPerCarton,
      }],
    }))
  }

  function setOfferPrice(sku, v) {
    setCfg((c) => ({ ...c, products: c.products.map((p) => p.sku === sku ? { ...p, offerPrice: v } : p) }))
  }

  function removeProduct(sku) {
    setCfg((c) => ({ ...c, products: c.products.filter((p) => p.sku !== sku) }))
  }

  async function save() {
    setFlash(null); setSaving(true)
    try {
      const res = await fetch('/api/admin/offers-page', {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: cfg.enabled,
          title: cfg.title,
          subtitle: cfg.subtitle,
          endsAt: localInputToIso(cfg.endsAt),
          heroBanner: cfg.heroBanner,
          smallBanners: cfg.smallBanners,
          products: cfg.products.map((p) => ({ sku: p.sku, offerPrice: Number(p.offerPrice) })),
        }),
      })
      const d = await res.json()
      if (!res.ok || !d.ok) { setFlash({ type: 'err', msg: d.error || 'Could not save.' }); return }
      setFlash({ type: 'ok', msg: 'Offers page saved successfully.' })
    } catch {
      setFlash({ type: 'err', msg: 'Network error while saving.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
  if (forbidden) {
    return (
      <div className="max-w-lg mx-auto py-24 text-center">
        <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Super admin only</h1>
        <p className="text-sm text-slate-500">Only the super admin can manage the offers landing page.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <BadgePercent className="h-6 w-6 text-red-600" /> Offers Landing Page
          </h1>
          <p className="text-sm text-slate-500">Curate banners and special-price products for <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">/offers</span></p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/offers" target="_blank">Preview <ExternalLink className="h-3.5 w-3.5 ml-1" /></Link>
          </Button>
          <Button onClick={save} disabled={saving} size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />} Save changes
          </Button>
        </div>
      </div>

      {flash ? (
        <div className={cn('rounded-xl px-4 py-3 text-sm flex items-center gap-2 border',
          flash.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700')}>
          {flash.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {flash.msg}
        </div>
      ) : null}

      {/* Live toggle + copy */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900">Page live</div>
            <div className="text-[11px] text-slate-500">When off, /offers shows a "no live offers" message and offer prices stop applying at checkout.</div>
          </div>
          <button
            type="button"
            onClick={() => setCfg((c) => ({ ...c, enabled: !c.enabled }))}
            className={cn('relative h-7 w-12 rounded-full transition-colors shrink-0', cfg.enabled ? 'bg-emerald-500' : 'bg-slate-300')}
          >
            <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', cfg.enabled ? 'left-[22px]' : 'left-0.5')} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">Page title</div>
            <input className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={cfg.title} onChange={(e) => setCfg((c) => ({ ...c, title: e.target.value }))} placeholder="Limited-Time Wholesale Offers" />
          </label>
          <label className="block">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">Subtitle</div>
            <input className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" value={cfg.subtitle} onChange={(e) => setCfg((c) => ({ ...c, subtitle: e.target.value }))} placeholder="Hand-picked carton deals…" />
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">Offer ends at (countdown)</div>
            <input
              type="datetime-local"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={cfg.endsAt}
              onChange={(e) => setCfg((c) => ({ ...c, endsAt: e.target.value }))}
            />
            <div className="mt-1 text-[11px] text-slate-500">
              A live countdown shows on /offers. After this time the page shows "offer ended" and offer prices STOP applying at checkout automatically. Leave blank for no expiry.
              {cfg.endsAt ? (
                <button type="button" onClick={() => setCfg((c) => ({ ...c, endsAt: '' }))} className="ml-1 text-red-600 font-semibold hover:underline">Clear</button>
              ) : null}
            </div>
          </label>
        </div>
      </div>

      {/* Banners */}
      <div className="space-y-4">
        <BannerEditor
          label="Hero banner (large)"
          hint="Full-width banner at the top. Recommended ~1600×550px."
          banner={cfg.heroBanner}
          onChange={(b) => setCfg((c) => ({ ...c, heroBanner: b }))}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BannerEditor
            label="Small banner 1"
            hint="Left of the pair. Recommended ~800×350px."
            banner={cfg.smallBanners[0]}
            onChange={(b) => setCfg((c) => ({ ...c, smallBanners: [b, c.smallBanners[1]] }))}
          />
          <BannerEditor
            label="Small banner 2"
            hint="Right of the pair. Recommended ~800×350px."
            banner={cfg.smallBanners[1]}
            onChange={(b) => setCfg((c) => ({ ...c, smallBanners: [c.smallBanners[0], b] }))}
          />
        </div>
      </div>

      {/* Products */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 space-y-4">
        <div>
          <div className="text-sm font-bold text-slate-900">Offer products ({cfg.products.length})</div>
          <div className="text-[11px] text-slate-500">Search and add products, then set the special offer price per pair. Max 24.</div>
        </div>

        <ProductPicker selectedSkus={selectedSkus} onAdd={addProduct} />

        {cfg.products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
            No products added yet — search above to add your first offer product.
          </div>
        ) : (
          <div className="space-y-2">
            {cfg.products.map((p) => {
              const op = Number(p.offerPrice)
              const orig = Number(p._retailerPrice)
              const pct = orig > 0 && op > 0 && op < orig ? Math.round(((orig - op) / orig) * 100) : 0
              return (
                <div key={p.sku} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5">
                  <div className="h-12 w-12 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                    {p._image ? <img src={p._image} alt="" className="w-full h-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p._name || p.sku}</div>
                    <div className="text-[11px] text-slate-500">
                      {p.sku}
                      {orig ? <> · Retail {currency(orig)}/pair</> : null}
                      {pct > 0 ? <span className="ml-1 text-red-600 font-bold">→ {pct}% OFF</span> : null}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">₹</span>
                      <input
                        className="w-28 rounded-lg border border-slate-200 pl-6 pr-2 py-1.5 text-sm font-semibold"
                        inputMode="numeric"
                        placeholder="Offer / pair"
                        value={p.offerPrice}
                        onChange={(e) => setOfferPrice(p.sku, e.target.value.replace(/[^\d]/g, ''))}
                      />
                    </div>
                    <button type="button" onClick={() => removeProduct(p.sku)} className="h-8 w-8 rounded-lg grid place-items-center text-red-500 hover:bg-red-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bottom save */}
      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} className="rounded-xl bg-blue-600 hover:bg-blue-700">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />} Save changes
        </Button>
      </div>
    </div>
  )
}
