'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package, ChevronRight, Save, Upload, CheckCircle2, AlertCircle,
  IndianRupee, Layers, Tag, Palette, Ruler, X, Loader2, ImagePlus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const CATEGORIES = ['Sports Shoes','Formal Shoes','Ladies Flats','Kids Footwear','Safety Footwear','Boots','Slippers','Casual']
const GENDERS = ['Men', 'Women', 'Unisex', 'Boys', 'Girls']

export default function AddSingleProductPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '', category: '', gender: '', mrp: '', sku: '', material: '',
    colors: '', sizes: '', dispatch: 'Within 3 days', description: '',
    pairsPerCarton: 16,
    sizeDistribution: '',
  })
  const [images, setImages] = useState([]) // [{ url, key, name, size, previewUrl }]
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); setFlash({ type: '', msg: '' }) }

  async function onPickFiles(e) {
    const list = Array.from(e.target.files || [])
    if (list.length === 0) return
    if (images.length + list.length > 5) {
      setFlash({ type: 'error', msg: 'Max 5 images per product.' })
      return
    }
    setUploading(true); setFlash({ type: '', msg: '' })
    try {
      const fd = new FormData()
      list.forEach((f) => fd.append('files', f))
      const res = await fetch('/api/uploads', { method: 'POST', credentials: 'include', body: fd })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed')
      // Add local preview URL
      const withPreview = data.files.map((f, i) => ({
        ...f, previewUrl: URL.createObjectURL(list[i]),
      }))
      setImages((prev) => [...prev, ...withPreview])
    } catch (err) {
      setFlash({ type: 'error', msg: err.message || 'Upload failed' })
    } finally {
      setUploading(false)
      e.target.value = ''  // reset input
    }
  }

  function removeImage(i) {
    setImages((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          mrp: Number(form.mrp),
          pairsPerCarton: Number(form.pairsPerCarton) || 16,
          sizeDistribution: form.sizeDistribution || undefined,
          images: images.map((i) => i.url),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) { setFlash({ type: 'error', msg: data.error || 'Save failed' }); return }
      setFlash({ type: 'success', msg: `Product "${data.product.name}" published successfully!` })
      // Reset form after 1.5s and go to dashboard
      setTimeout(() => router.push('/seller/dashboard'), 1500)
    } catch {
      setFlash({ type: 'error', msg: 'Network error.' })
    } finally { setSaving(false) }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Add Single Product</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <Package className="h-6 w-6 text-blue-600" /> Add Single Product
        </h1>
        <p className="mt-1 text-sm text-slate-500">List a new SKU on the Procur marketplace.</p>
      </div>

      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          <form onSubmit={submit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Product Name" required>
                <input value={form.name} onChange={(e) => set('name', e.target.value)} className="tf" placeholder="e.g. Sports Runner Pro" required />
              </Field>
              <Field label="SKU / Product Code" required>
                <input value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} className="tf font-mono" placeholder="e.g. SPRUN-001" required />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Category" required icon={Tag}>
                <select value={form.category} onChange={(e) => set('category', e.target.value)} required className="tf">
                  <option value="">Select category…</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Gender" required>
                <select value={form.gender} onChange={(e) => set('gender', e.target.value)} required className="tf">
                  <option value="">Select…</option>
                  {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="MRP / Wholesale Price (₹)" required icon={IndianRupee}>
                <input value={form.mrp} onChange={(e) => set('mrp', e.target.value)} type="number" min="1" required className="tf" placeholder="599" />
              </Field>
              <Field label="Material" icon={Layers}>
                <input value={form.material} onChange={(e) => set('material', e.target.value)} className="tf" placeholder="e.g. PU Leather" />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Available Colors" icon={Palette} hint="Comma-separated: White, Red, Black">
                <input value={form.colors} onChange={(e) => set('colors', e.target.value)} className="tf" placeholder="White, Red, Black" />
              </Field>
              <Field label="Available Sizes" icon={Ruler} hint="UK sizes, comma-separated: 6, 7, 8, 9">
                <input value={form.sizes} onChange={(e) => set('sizes', e.target.value)} className="tf" placeholder="6, 7, 8, 9" />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Pairs per Carton" required icon={Package}
                hint="Retailers can only order in multiples of a carton. Minimum order = 1 carton.">
                <input value={form.pairsPerCarton}
                  onChange={(e) => set('pairsPerCarton', e.target.value.replace(/\D/g, '') || '')}
                  type="number" min="1" step="1" required className="tf" placeholder="16" />
              </Field>
              <Field label="Lead Time / Dispatch">
                <input value={form.dispatch} onChange={(e) => set('dispatch', e.target.value)} className="tf" placeholder="Within 3 days" />
              </Field>
            </div>

            <Field label="Size-wise Pair Distribution (per carton)" icon={Ruler}
              hint={`How many pairs of each size go inside ONE carton. Format: "6:2, 7:4, 8:4, 9:4, 10:2". Total must equal ${form.pairsPerCarton || 16}. Leave blank for an even split.`}>
              <input value={form.sizeDistribution}
                onChange={(e) => set('sizeDistribution', e.target.value)}
                className="tf font-mono" placeholder="6:2, 7:4, 8:4, 9:4, 10:2" />
            </Field>

            <Field label="Description">
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={4}
                placeholder="Product highlights, use-cases, quality certifications…" className="tf min-h-[96px]" />
            </Field>

            <Field label="Product Images" hint="Up to 5 images · JPG/PNG/WebP · Max 8 MB each">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {images.map((img, i) => (
                  <div key={img.key} className="relative aspect-square rounded-xl overflow-hidden border-2 border-slate-200 bg-slate-50 group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.previewUrl || img.url} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 h-6 w-6 grid place-items-center rounded-full bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 transition">
                      <X className="h-3 w-3" />
                    </button>
                    {i === 0 && <span className="absolute bottom-1 left-1 rounded-full bg-blue-600 text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5">Cover</span>}
                  </div>
                ))}
                {images.length < 5 && (
                  <label className={cn(
                    'aspect-square rounded-xl border-2 border-dashed grid place-items-center cursor-pointer transition',
                    uploading ? 'border-blue-300 bg-blue-50' : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
                  )}>
                    <input type="file" accept="image/*" multiple onChange={onPickFiles} className="hidden" disabled={uploading} />
                    <div className="text-center px-2">
                      {uploading ? <Loader2 className="h-6 w-6 text-blue-600 mx-auto animate-spin" /> : <ImagePlus className="h-6 w-6 text-slate-400 mx-auto" />}
                      <div className="mt-1 text-[10px] font-semibold text-slate-600">{uploading ? 'Uploading…' : 'Add'}</div>
                    </div>
                  </label>
                )}
              </div>
            </Field>

            <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-slate-100">
              <FlashMessage flash={flash} />
              <div className="flex gap-2">
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/seller/dashboard">Cancel</Link>
                </Button>
                <Button type="submit" disabled={saving || uploading} className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-70">
                  {saving ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Publishing…</>) : (<><Save className="h-4 w-4 mr-2" /> Publish Product</>)}
                </Button>
              </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
              .tf { width:100%; height:44px; padding:0 12px; border-radius:12px; border:1px solid #e2e8f0;
                    background:#fff; color:#0f172a; font-size:14px; outline:none;
                    transition: border-color .15s, box-shadow .15s; }
              textarea.tf { padding: 10px 12px; height: auto; }
              .tf:focus { border-color:#2563eb; box-shadow: 0 0 0 4px rgb(219 234 254); }
            ` }} />
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

function Field({ label, required, icon: Icon, hint, children }) {
  return (
    <label className="block">
      <div className="mb-1 text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
        {Icon && <Icon className="h-3 w-3 text-slate-400" />}
        {label}{required && <span className="text-red-500">*</span>}
      </div>
      {children}
      {hint && <div className="mt-1 text-[10px] text-slate-500">{hint}</div>}
    </label>
  )
}

function FlashMessage({ flash }) {
  return (
    <AnimatePresence>
      {flash.msg && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={cn('inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs',
            flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          )}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {flash.msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
