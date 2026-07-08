'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package, ChevronRight, Save, Upload, CheckCircle2, AlertCircle, Sparkles,
  IndianRupee, Layers, Tag, Palette, Ruler,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const CATEGORIES = ['Sports Shoes','Formal Shoes','Ladies Flats','Kids Footwear','Safety Footwear','Boots','Slippers','Casual']
const GENDERS = ['Men', 'Women', 'Unisex', 'Boys', 'Girls']

export default function AddSingleProductPage() {
  const [form, setForm] = useState({
    name: '', category: '', gender: '', mrp: '', sku: '', material: '',
    colors: '', sizes: '', dispatch: 'Within 3 days', description: '',
  })
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })); setFlash({ type: '', msg: '' }) }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    // Placeholder submit — real endpoint will come in Sprint 3.2
    await new Promise((r) => setTimeout(r, 900))
    setSaving(false)
    setFlash({ type: 'success', msg: `Product "${form.name}" added successfully (draft).` })
    setForm({ name: '', category: '', gender: '', mrp: '', sku: '', material: '', colors: '', sizes: '', dispatch: 'Within 3 days', description: '' })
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

            <Field label="Lead Time / Dispatch">
              <input value={form.dispatch} onChange={(e) => set('dispatch', e.target.value)} className="tf" placeholder="Within 3 days" />
            </Field>

            <Field label="Description">
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={4}
                placeholder="Product highlights, use-cases, quality certifications…" className="tf min-h-[96px]" />
            </Field>

            <Field label="Product Images (upload UI coming in Sprint 3.2)">
              <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Upload className="h-6 w-6 text-slate-400 mx-auto" />
                <div className="mt-2 text-xs text-slate-500">Drag & drop or click to upload images (max 5)</div>
                <div className="mt-1 text-[10px] text-slate-400">Image upload wiring will land with S3 integration.</div>
              </div>
            </Field>

            <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-slate-100">
              <FlashMessage flash={flash} />
              <div className="flex gap-2">
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/seller/dashboard">Cancel</Link>
                </Button>
                <Button type="submit" disabled={saving} className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700">
                  {saving ? 'Saving…' : (<><Save className="h-4 w-4 mr-2" /> Add Product</>)}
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
