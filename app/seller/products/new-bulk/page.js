'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, ChevronRight, FileSpreadsheet, Download, CheckCircle2, AlertCircle,
  Info, Loader2, ArrowRight, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function AddBulkProductPage() {
  const router = useRouter()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)  // { rows, errors, total }
  const [parsing, setParsing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [result, setResult] = useState(null)

  function onFileChange(e) {
    const f = e.target.files?.[0]
    if (f) { setFile(f); setPreview(null); setResult(null); setFlash({ type: '', msg: '' }) }
  }
  function clearFile() { setFile(null); setPreview(null); setResult(null); setFlash({ type: '', msg: '' }) }

  async function doParse() {
    if (!file) return
    setParsing(true); setFlash({ type: '', msg: '' })
    try {
      const fd = new FormData(); fd.append('file', file)
      const res = await fetch('/api/products/bulk/parse', { method: 'POST', credentials: 'include', body: fd })
      const data = await res.json()
      if (!res.ok || !data.ok) { setFlash({ type: 'error', msg: data.error || 'Parse failed' }); return }
      setPreview(data)
      if (data.rows.length === 0) setFlash({ type: 'error', msg: 'No valid rows found in file.' })
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setParsing(false) }
  }

  async function doPublish() {
    if (!preview?.rows?.length) return
    setPublishing(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/products/bulk', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: preview.rows }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) { setFlash({ type: 'error', msg: data.error || 'Publish failed' }); return }
      setResult(data)
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setPublishing(false) }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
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
        <StepCard step="1" title="Download Template" description="Get a sample CSV with all required columns" cta={
          <a href="/api/products/bulk/template" download="procur-products-template.csv"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 h-9 px-3 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition">
            <Download className="h-3.5 w-3.5" /> template.csv
          </a>
        } />
        <StepCard step="2" title="Fill Products" description="Name, SKU, Category, MRP, Colors, Sizes, Pairs per Carton (default 16) + up to 5 image URLs" />
        <StepCard step="3" title="Upload & Publish" description="Review the preview and publish in one click" />
      </div>

      {/* Uploader / Preview / Result */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          {!result ? (
            <div className="space-y-5">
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
                        <div className="mt-0.5 text-xs text-slate-500">CSV, XLSX up to 5 MB (max 500 products)</div>
                      </>
                    )}
                  </div>
                </label>
              </label>

              {flash.msg && <FlashInline flash={flash} />}

              {!preview ? (
                <div className="flex items-center justify-end gap-2">
                  <Button asChild variant="outline" className="rounded-xl"><Link href="/seller/dashboard">Cancel</Link></Button>
                  <Button onClick={doParse} disabled={!file || parsing}
                    className="rounded-xl h-11 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60">
                    {parsing ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Parsing…</>) : (<><Upload className="h-4 w-4 mr-2" /> Parse & Preview</>)}
                  </Button>
                </div>
              ) : (
                <PreviewPanel preview={preview} file={file} onClear={clearFile} onPublish={doPublish} publishing={publishing} />
              )}
            </div>
          ) : (
            <ResultPanel result={result} onDone={() => router.push('/seller/dashboard')} onAnother={clearFile} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------------- Sub-components ---------------- */

function PreviewPanel({ preview, file, onClear, onPublish, publishing }) {
  const { rows, errors, total } = preview
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-3">
          <div className="text-sm">
            <div className="font-semibold text-slate-900">{file.name}</div>
            <div className="text-xs text-slate-500">{total} valid rows · {errors.length} error rows</div>
          </div>
          <button onClick={onClear} className="h-8 w-8 grid place-items-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClear} className="rounded-xl">Re-upload</Button>
          <Button onClick={onPublish} disabled={publishing || rows.length === 0}
            className="rounded-xl h-11 px-5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60">
            {publishing
              ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Publishing…</>)
              : (<>Publish {rows.length} products <ArrowRight className="h-4 w-4 ml-2" /></>)}
          </Button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <div className="font-semibold inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.length} row(s) have issues and will be skipped</div>
          <ul className="mt-1 ml-4 list-disc space-y-0.5">
            {errors.slice(0, 5).map((e, i) => <li key={i}>Row {e.row}: {e.errors.join(', ')}</li>)}
            {errors.length > 5 && <li>… and {errors.length - 5} more</li>}
          </ul>
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-[1.2fr,1fr,1fr,72px,60px,72px,1.2fr] gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            <div>Name</div>
            <div>SKU</div>
            <div>Category</div>
            <div>MRP</div>
            <div>Images</div>
            <div title="Pairs per carton">Pairs / Ctn</div>
            <div>Colors / Sizes</div>
          </div>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {rows.slice(0, 20).map((r, i) => {
              const imgCount = String(r.images || '').split(',').map(s => s.trim()).filter(Boolean).length
              const ppc = Number(r.pairsPerCarton) > 0 ? Number(r.pairsPerCarton) : null
              return (
                <div key={i} className="grid grid-cols-[1.2fr,1fr,1fr,72px,60px,72px,1.2fr] gap-3 px-4 py-2.5 text-xs items-center">
                  <div className="font-semibold text-slate-900 truncate">{r.name}</div>
                  <div className="font-mono text-slate-600 truncate">{r.sku || '—'}</div>
                  <div className="text-slate-600 truncate">{r.category}</div>
                  <div className="font-semibold text-slate-900">₹{r.mrp}</div>
                  <div className={cn('text-[11px] font-medium', imgCount ? 'text-emerald-700' : 'text-slate-400')}>
                    {imgCount ? `${imgCount} img` : '—'}
                  </div>
                  <div className={cn('text-[11px] font-semibold',
                    ppc ? 'text-blue-700' : 'text-slate-400 italic')}>
                    {ppc ? `${ppc} pairs` : 'default 16'}
                  </div>
                  <div className="text-slate-500 text-[11px] truncate">{r.colors || '—'} · {r.sizes || '—'}</div>
                </div>
              )
            })}
          </div>
          {rows.length > 20 && (
            <div className="px-4 py-2 bg-slate-50/60 text-center text-[11px] text-slate-500">Showing first 20 of {rows.length} rows</div>
          )}
        </div>
      )}
    </div>
  )
}

function ResultPanel({ result, onDone, onAnother }) {
  const success = result.created > 0
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-center py-6">
      <div className={cn('mx-auto h-16 w-16 rounded-2xl grid place-items-center shadow-lg',
        success ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30 text-white' : 'bg-red-100 text-red-600')}>
        {success ? <CheckCircle2 className="h-8 w-8" /> : <AlertCircle className="h-8 w-8" />}
      </div>
      <h2 className="mt-4 text-2xl font-bold text-slate-900">
        {success ? `${result.created} products published!` : 'No products were published'}
      </h2>
      {result.failed?.length > 0 && (
        <div className="mt-3 mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 text-left">
          <div className="font-semibold mb-1">{result.failed.length} row(s) failed:</div>
          <ul className="ml-4 list-disc space-y-0.5">
            {result.failed.slice(0, 5).map((f, i) => <li key={i}><strong>Row {f.row}</strong> ({f.name}): {f.error}</li>)}
            {result.failed.length > 5 && <li>… and {result.failed.length - 5} more</li>}
          </ul>
        </div>
      )}
      <div className="mt-6 flex justify-center gap-2 flex-wrap">
        <Button onClick={onAnother} variant="outline" className="rounded-xl"><Upload className="h-4 w-4 mr-2" /> Upload another</Button>
        <Button onClick={onDone} className="rounded-xl bg-blue-600 hover:bg-blue-700">Back to Dashboard <ArrowRight className="h-4 w-4 ml-2" /></Button>
      </div>
    </motion.div>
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

function FlashInline({ flash }) {
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
        className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
          flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        )}>
        {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
        {flash.msg}
      </motion.div>
    </AnimatePresence>
  )
}
