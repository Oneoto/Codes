'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, ChevronRight, FileSpreadsheet, Download, CheckCircle2, AlertCircle,
  Info, FileText, ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function AddBulkProductPage() {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)

  function onFileChange(e) {
    const f = e.target.files?.[0]
    if (f) setFile(f)
  }

  async function submit(e) {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    // Placeholder — real endpoint will parse CSV/XLSX in Sprint 3.3
    await new Promise((r) => setTimeout(r, 1200))
    setUploading(false)
    setResult({ ok: true, rows: 12, warnings: 1, skipped: 0 })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">Add Bulk Product</span>
        </div>
        <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <Upload className="h-6 w-6 text-violet-600" /> Add Bulk Product
        </h1>
        <p className="mt-1 text-sm text-slate-500">Upload a CSV or Excel file to onboard multiple products at once.</p>
      </div>

      {/* Steps */}
      <div className="grid md:grid-cols-3 gap-3">
        <StepCard step="1" title="Download Template" description="Get the sample CSV file with all required columns" cta={
          <Button variant="outline" className="rounded-lg h-9 text-xs">
            <Download className="h-3.5 w-3.5 mr-1" /> template.csv
          </Button>
        } />
        <StepCard step="2" title="Fill Products" description="One row per product with Name, SKU, MRP, Category, Sizes, Colors" />
        <StepCard step="3" title="Upload & Publish" description="Review the preview, fix any warnings, and publish in one click" />
      </div>

      {/* Uploader */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          <form onSubmit={submit} className="space-y-5">
            <label className="block">
              <div className="mb-2 text-xs font-semibold text-slate-700 uppercase tracking-widest">Upload File</div>
              <label className="cursor-pointer block">
                <input type="file" accept=".csv,.xlsx,.xls" onChange={onFileChange} className="hidden" />
                <div className={cn(
                  'rounded-2xl border-2 border-dashed p-8 text-center transition',
                  file ? 'border-blue-400 bg-blue-50/50' : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
                )}>
                  <div className="mx-auto h-14 w-14 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
                    <FileSpreadsheet className="h-7 w-7 text-blue-600" />
                  </div>
                  {file ? (
                    <>
                      <div className="mt-3 font-semibold text-slate-900">{file.name}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB · Click to change file</div>
                    </>
                  ) : (
                    <>
                      <div className="mt-3 font-semibold text-slate-900">Click to upload or drag & drop</div>
                      <div className="mt-0.5 text-xs text-slate-500">CSV, XLSX up to 5 MB (max 500 products per file)</div>
                    </>
                  )}
                </div>
              </label>
            </label>

            <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-xs text-amber-800 inline-flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">CSV parsing & validation coming in Sprint 3.3.</div>
                <div className="mt-0.5">Right now, uploads show a preview only — nothing is persisted yet.</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/seller/dashboard">Cancel</Link>
              </Button>
              <Button type="submit" disabled={!file || uploading}
                className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60">
                {uploading ? 'Uploading…' : (<><Upload className="h-4 w-4 mr-2" /> Upload & Preview</>)}
              </Button>
            </div>

            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-emerald-900">File processed successfully</div>
                      <div className="mt-1 text-sm text-emerald-800">
                        {result.rows} products found · {result.warnings} warnings · {result.skipped} skipped
                      </div>
                      <div className="mt-2 text-xs text-emerald-700">Publishing pipeline will be wired up in Sprint 3.3.</div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

function StepCard({ step, title, description, cta }) {
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-4">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-blue-600 text-white text-xs font-bold grid place-items-center">{step}</div>
          <div className="font-semibold text-slate-900 text-sm">{title}</div>
        </div>
        <div className="mt-2 text-xs text-slate-500">{description}</div>
        {cta && <div className="mt-3">{cta}</div>}
      </CardContent>
    </Card>
  )
}
