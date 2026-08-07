'use client'

/**
 * Super Admin — Product Management
 * --------------------------------
 * • Cross-catalogue table with checkbox multi-select.
 * • Per-row: Edit (drawer), Publish toggle, Out-of-stock toggle, Delete.
 * • Bulk actions bar (visible when items selected): Approve / Unpublish /
 *   Out of stock / Delete.
 */
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Package, Search, RefreshCw, Eye, EyeOff, Loader2, Trash2, Edit3, X,
  CheckSquare, Square, CheckCircle2, AlertCircle, AlertTriangle, PackageX,
  IndianRupee, Boxes, Save, ChevronDown, Link2, Copy, Check,
  Download, FileSpreadsheet, FileText, Clock, Send, Mail, Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminProducts() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [selection, setSelection] = useState(new Set())
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null) // { ids, mode: 'single'|'bulk' }
  const [bulkBusy, setBulkBusy] = useState('')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams(); if (q) p.set('q', q)
      const res = await fetch('/api/admin/products?' + p.toString(), { credentials: 'include' })
      const d = await res.json(); if (d.ok) setRows(d.products)
      setSelection(new Set())
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function togglePublish(p) {
    setBusy(p.id)
    try {
      const res = await fetch(`/api/admin/products/${p.id}/publish`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !p.published }),
      })
      const d = await res.json()
      if (d.ok) setRows((prev) => prev.map((x) => (x.id === p.id ? { ...x, published: !p.published } : x)))
    } finally { setBusy('') }
  }

  async function toggleStock(p) {
    setBusy(p.id)
    try {
      const outNow = p.outOfStock || Number(p.stock || 0) === 0
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outNow ? { stock: 10, outOfStock: false } : { stock: 0 }),
      })
      const d = await res.json()
      if (d.ok) setRows((prev) => prev.map((x) => (x.id === p.id ? d.product : x)))
    } finally { setBusy('') }
  }

  async function runBulk(action) {
    if (selection.size === 0) return
    setBulkBusy(action)
    try {
      const res = await fetch('/api/admin/products/bulk', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selection), action }),
      })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error || 'Bulk action failed.' }); return }
      setFlash({ type: 'success', msg: `Bulk ${action.replace(/_/g, ' ')} applied to ${d.affected} product(s).` })
      await load()
    } finally { setBulkBusy('') }
  }

  // One-shot maintenance action: aligns the legacy `status`, `published`,
  // `readyStock` and `outOfStock` fields on ALL existing products so the
  // public /categories/[slug] page shows exactly the same set that the admin
  // panel marks as "Live". Safe to run repeatedly.
  const [syncing, setSyncing] = useState(false)
  async function syncVisibility() {
    if (syncing) return
    if (!confirm('Sync visibility fields on all products?\n\nThis normalises legacy products so the public /categories page always shows what admin marks as Live. Safe to run multiple times.')) return
    setSyncing(true)
    try {
      const res = await fetch('/api/admin/products/backfill-visibility', {
        method: 'POST', credentials: 'include',
      })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error || 'Sync failed.' }); return }
      const s = d.summary || {}
      const total =
        (s.addedPublishedFlag || 0) +
        (s.derivedStatusPublished || 0) +
        (s.derivedStatusArchived || 0) +
        (s.archivedFromUnpublished || 0) +
        (s.readyStockSynced || 0) +
        (s.categorySlugFixed || 0)
      const perSlugStr = s.perSlug && Object.keys(s.perSlug).length
        ? ' → ' + Object.entries(s.perSlug).map(([k, v]) => `${k}: ${v}`).join(', ')
        : ''
      setFlash({
        type: 'success',
        msg: total === 0
          ? 'All products are already in sync — no changes needed.'
          : `Normalised ${total} product row(s). +published: ${s.addedPublishedFlag || 0}, status→published: ${s.derivedStatusPublished || 0}, status→archived: ${(s.derivedStatusArchived || 0) + (s.archivedFromUnpublished || 0)}, stock synced: ${s.readyStockSynced || 0}, category slugs fixed: ${s.categorySlugFixed || 0}${perSlugStr}.`,
      })
      await load()
    } finally { setSyncing(false) }
  }

  async function deleteSingle(id) {
    setBusy(id)
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE', credentials: 'include' })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error || 'Delete failed.' }); return }
      setRows((prev) => prev.filter((x) => x.id !== id))
      setFlash({ type: 'success', msg: 'Product deleted.' })
    } finally { setBusy(''); setConfirmDelete(null) }
  }

  // Copy the public share link (`/p/{slug}`) for a product to the clipboard.
  const [copiedId, setCopiedId] = useState('')
  async function copyShareLink(p) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const url = `${origin}/p/${p.slug || p.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(p.id)
      setFlash({ type: 'success', msg: `Share link copied — ${url}` })
      setTimeout(() => setCopiedId(''), 2000)
    } catch {
      // Some browsers block clipboard in insecure contexts — prompt fallback.
      window.prompt('Copy this share link:', url)
    }
  }

  // Scheduled export state — dashboard modal.
  const [scheduleOpen, setScheduleOpen] = useState(false)
  // When products are selected → export only those. Otherwise → export all
  // rows matching the current search query.
  const [exporting, setExporting] = useState('')
  const [exportOpen, setExportOpen] = useState(false)
  async function exportProducts(format) {
    if (exporting) return
    setExporting(format)
    setExportOpen(false)
    try {
      const url = new URL('/api/admin/products/export', window.location.origin)
      url.searchParams.set('format', format)
      if (q) url.searchParams.set('q', q)
      if (selection.size > 0) {
        url.searchParams.set('ids', Array.from(selection).join(','))
      }
      const res = await fetch(url.toString(), { credentials: 'include' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setFlash({ type: 'error', msg: err.error || `Export failed (${res.status}).` })
        return
      }
      const blob = await res.blob()
      const contentDisposition = res.headers.get('content-disposition') || ''
      const match = /filename="([^"]+)"/.exec(contentDisposition)
      const filename = match?.[1] || `procur-products-${new Date().toISOString().slice(0, 10)}.${format}`
      const link = document.createElement('a')
      const dlUrl = URL.createObjectURL(blob)
      link.href = dlUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(dlUrl)
      const scope = selection.size > 0 ? `${selection.size} selected` : (q ? `search "${q}"` : 'all')
      setFlash({ type: 'success', msg: `Downloaded ${filename} (${scope}).` })
    } catch (e) {
      setFlash({ type: 'error', msg: e?.message || 'Export failed.' })
    } finally {
      setExporting('')
    }
  }

  const filtered = useMemo(() => {
    if (!q) return rows
    const query = q.toLowerCase()
    return rows.filter((r) => r.name?.toLowerCase().includes(query) || r.sku?.toLowerCase().includes(query) || r.manufacturer?.name?.toLowerCase().includes(query))
  }, [rows, q])

  const allSelectedIds = useMemo(() => new Set(filtered.map((r) => r.id)), [filtered])
  const allSelected = filtered.length > 0 && filtered.every((r) => selection.has(r.id))
  function toggleSelectAll() {
    if (allSelected) setSelection(new Set())
    else setSelection(new Set(allSelectedIds))
  }
  function toggleOne(id) {
    setSelection((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Package className="h-6 w-6 text-blue-600" /> Product Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">Edit prices, stock, publish state, or delete products across the platform.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setScheduleOpen(true)}
            className="rounded-xl h-10 border-blue-200 text-blue-700 hover:bg-blue-50"
            title="Configure daily auto-email of the product catalogue"
          >
            <Clock className="h-4 w-4 mr-1.5" /> Schedule
          </Button>
          <div className="relative">
            <Button
              onClick={() => setExportOpen((v) => !v)}
              disabled={!!exporting}
              className="rounded-xl h-10 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              title="Export products to Excel / Google Sheets"
            >
              {exporting
                ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Exporting…</>
                : <><Download className="h-4 w-4 mr-1.5" /> Export {selection.size > 0 ? `(${selection.size})` : 'all'}<ChevronDown className="h-3.5 w-3.5 ml-1 opacity-80" /></>
              }
            </Button>
            {exportOpen && !exporting && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden z-20">
                  <div className="px-4 py-2 text-[10px] uppercase tracking-widest font-bold text-slate-500 bg-slate-50 border-b border-slate-100">
                    Choose format
                  </div>
                  <button onClick={() => exportProducts('csv')}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-100 inline-flex items-start gap-3">
                    <FileText className="h-5 w-5 mt-0.5 text-emerald-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900">CSV (.csv)</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Opens in Excel, Google Sheets, Numbers. Best for import back into Procur bulk upload.</div>
                    </div>
                  </button>
                  <button onClick={() => exportProducts('xlsx')}
                    className="w-full text-left px-4 py-3 hover:bg-slate-50 inline-flex items-start gap-3">
                    <FileSpreadsheet className="h-5 w-5 mt-0.5 text-blue-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900">Excel (.xlsx)</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Formatted headers with auto-filter. Excel-native format.</div>
                    </div>
                  </button>
                  <div className="px-4 py-2 text-[10px] text-slate-500 bg-slate-50 border-t border-slate-100">
                    {selection.size > 0
                      ? `Exporting ${selection.size} selected product(s).`
                      : q
                        ? `Exporting rows matching "${q}".`
                        : 'Exporting the whole catalogue.'}
                  </div>
                </div>
              </>
            )}
          </div>
          <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh</Button>
        </div>
      </div>

      <Flash flash={flash} onClose={() => setFlash({ type: '', msg: '' })} />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <form onSubmit={(e) => e.preventDefault()} className="relative max-w-md w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, SKU, or manufacturer…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </form>
        <Button variant="outline" onClick={syncVisibility} disabled={syncing}
          className="rounded-xl h-10 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
          title="Aligns status / published / stock fields on all products so the public /categories page shows exactly what admin marks as Live.">
          {syncing ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
          Sync visibility fields
        </Button>
      </div>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selection.size > 0 && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="rounded-2xl bg-slate-900 text-white p-3 flex items-center justify-between flex-wrap gap-3 shadow-lg">
            <div className="text-sm inline-flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-blue-300" /> <span className="font-bold">{selection.size}</span> selected
              <button onClick={() => setSelection(new Set())} className="ml-2 text-xs text-slate-400 hover:text-white underline">Clear</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <BulkBtn onClick={() => runBulk('publish')} busy={bulkBusy === 'publish'} tone="emerald"><Eye className="h-3.5 w-3.5 mr-1.5" /> Approve &amp; Publish</BulkBtn>
              <BulkBtn onClick={() => runBulk('unpublish')} busy={bulkBusy === 'unpublish'} tone="slate"><EyeOff className="h-3.5 w-3.5 mr-1.5" /> Unpublish</BulkBtn>
              <BulkBtn onClick={() => runBulk('out_of_stock')} busy={bulkBusy === 'out_of_stock'} tone="amber"><PackageX className="h-3.5 w-3.5 mr-1.5" /> Out of stock</BulkBtn>
              <BulkBtn onClick={() => setConfirmDelete({ ids: Array.from(selection), mode: 'bulk' })} busy={false} tone="red"><Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete</BulkBtn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left pl-4 py-3 w-10">
                <button onClick={toggleSelectAll} className="inline-flex items-center">
                  {allSelected ? <CheckSquare className="h-4 w-4 text-blue-600" /> : <Square className="h-4 w-4 text-slate-400" />}
                </button>
              </th>
              <th className="text-left py-3">Product</th>
              <th className="text-left py-3">SKU</th>
              <th className="text-left py-3">Manufacturer</th>
              <th className="text-left py-3">Category</th>
              <th className="text-right py-3">Base</th>
              <th className="text-right py-3">Retail</th>
              <th className="text-right py-3">Stock</th>
              <th className="text-center py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => {
              const isSelected = selection.has(p.id)
              const outOfStock = p.outOfStock || Number(p.stock || 0) === 0
              return (
                <tr key={p.id} className={cn('hover:bg-slate-50', isSelected && 'bg-blue-50/40')}>
                  <td className="pl-4 py-3">
                    <button onClick={() => toggleOne(p.id)}>
                      {isSelected ? <CheckSquare className="h-4 w-4 text-blue-600" /> : <Square className="h-4 w-4 text-slate-400" />}
                    </button>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-slate-100 grid place-items-center overflow-hidden shrink-0">
                        {p.images?.[0]
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          : <Package className="h-4 w-4 text-slate-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate max-w-[220px]">{p.name}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[220px]">{p.material || '—'} · {p.gender || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 font-mono text-xs text-slate-700">{p.sku}</td>
                  <td className="py-3 text-xs text-slate-700 truncate max-w-[140px]">{p.manufacturer?.name || '—'}</td>
                  <td className="py-3 text-xs text-slate-600">{p.category}</td>
                  <td className="py-3 text-right font-bold text-slate-900">{currency(p.basePrice || p.mrp)}</td>
                  <td className="py-3 text-right text-slate-700">{currency(p.retailerPrice)}</td>
                  <td className="py-3 text-right">
                    <span className={cn('font-semibold', outOfStock ? 'text-red-600' : 'text-slate-900')}>{Number(p.stock || 0)}</span>
                  </td>
                  <td className="py-3 text-center">
                    <div className="inline-flex flex-col items-center gap-0.5">
                      <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border',
                        p.published ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-200')}>
                        {p.published ? 'Live' : 'Hidden'}
                      </span>
                      {outOfStock && <span className="inline-block rounded-full bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 text-[9px] font-bold uppercase">Out of stock</span>}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => copyShareLink(p)}
                        className={cn('rounded-lg h-8 text-xs', copiedId === p.id ? 'text-emerald-700 border-emerald-200 bg-emerald-50' : 'text-blue-700 border-blue-200 hover:bg-blue-50')}
                        title="Copy public share link">
                        {copiedId === p.id ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setEditing(p)} className="rounded-lg h-8 text-xs" title="Edit">
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="outline" size="sm" disabled={busy === p.id} onClick={() => togglePublish(p)}
                        className="rounded-lg h-8 text-xs" title={p.published ? 'Unpublish' : 'Publish'}>
                        {busy === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> :
                          p.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button variant="outline" size="sm" disabled={busy === p.id} onClick={() => toggleStock(p)}
                        className={cn('rounded-lg h-8 text-xs', outOfStock ? 'text-emerald-700 border-emerald-200' : 'text-amber-700 border-amber-200')}
                        title={outOfStock ? 'Mark in stock' : 'Mark out of stock'}>
                        {outOfStock ? <Boxes className="h-3.5 w-3.5" /> : <PackageX className="h-3.5 w-3.5" />}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setConfirmDelete({ ids: [p.id], mode: 'single', name: p.name })}
                        className="rounded-lg h-8 text-xs text-red-700 border-red-200 hover:bg-red-50" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && !loading && (
              <tr><td colSpan={10} className="py-12 text-center text-sm text-slate-500">No products.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>

      <EditProductModal product={editing} onClose={() => setEditing(null)}
        onSaved={(prod) => {
          setRows((prev) => prev.map((x) => (x.id === prod.id ? prod : x)))
          setFlash({ type: 'success', msg: `${prod.name} updated.` })
          setEditing(null)
        }} />

      <ConfirmDeleteModal state={confirmDelete} onClose={() => setConfirmDelete(null)}
        onConfirmSingle={(id) => deleteSingle(id)}
        onConfirmBulk={async () => { await runBulk('delete'); setConfirmDelete(null) }}
      />

      <ScheduleExportModal open={scheduleOpen} onClose={() => setScheduleOpen(false)}
        onFlash={(msg, type = 'success') => setFlash({ type, msg })} />
    </div>
  )
}

/* ---------------- helpers ---------------- */

function Flash({ flash, onClose }) {
  if (!flash.msg) return null
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
      className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
        flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
      {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
      <span className="flex-1">{flash.msg}</span>
      <button onClick={onClose} className="opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </motion.div>
  )
}

function BulkBtn({ onClick, busy, tone, children }) {
  const tones = {
    emerald: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    slate:   'bg-slate-700 hover:bg-slate-600 text-white',
    amber:   'bg-amber-500 hover:bg-amber-600 text-white',
    red:     'bg-red-500 hover:bg-red-600 text-white',
  }[tone] || 'bg-white text-slate-900'
  return (
    <button onClick={onClick} disabled={busy}
      className={cn('inline-flex items-center rounded-lg px-3 h-8 text-xs font-semibold shadow-sm disabled:opacity-60', tones)}>
      {busy ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
      {children}
    </button>
  )
}

/* ---------------- Edit Product Modal ---------------- */

function EditProductModal({ product, onClose, onSaved }) {
  const [values, setValues] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!product) { setValues(null); return }
    setValues({
      name: product.name || '',
      category: product.category || '',
      gender: product.gender || '',
      material: product.material || '',
      mrp: product.basePrice || product.mrp || 0,
      stock: product.stock || 0,
      description: product.description || '',
      colors: Array.isArray(product.colors) ? product.colors.join(', ') : (product.colors || ''),
      sizes: Array.isArray(product.sizes) ? product.sizes.join(', ') : (product.sizes || ''),
      dispatch: product.dispatch || '',
      published: !!product.published,
    })
    setError('')
  }, [product])
  if (!product || !values) return null

  async function submit(e) {
    e.preventDefault(); setSaving(true); setError('')
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          mrp: Number(values.mrp),
          stock: Number(values.stock),
          colors: values.colors,
          sizes: values.sizes,
        }),
      })
      const d = await res.json()
      if (!d.ok) { setError(d.error || 'Failed'); return }
      onSaved?.(d.product)
    } finally { setSaving(false) }
  }

  return (
    <ModalShell open={!!product} onClose={onClose} title="Edit Product"
      subtitle={<span className="font-mono text-slate-700">{product.sku}</span>} large>
      <form onSubmit={submit} className="space-y-4">
        <TextInput label="Product Name" value={values.name} onChange={(v) => setValues({ ...values, name: v })} />
        <div className="grid grid-cols-2 gap-4">
          <TextInput label="Category" value={values.category} onChange={(v) => setValues({ ...values, category: v })} />
          <TextInput label="Gender" value={values.gender} onChange={(v) => setValues({ ...values, gender: v })} placeholder="Men / Women / Kids / Unisex" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <TextInput label="Base Price (₹)" type="number" value={values.mrp} onChange={(v) => setValues({ ...values, mrp: v })} />
          <TextInput label="Stock" type="number" value={values.stock} onChange={(v) => setValues({ ...values, stock: v })} />
        </div>
        <TextInput label="Material" value={values.material} onChange={(v) => setValues({ ...values, material: v })} />
        <TextInput label="Colors (comma-separated)" value={values.colors} onChange={(v) => setValues({ ...values, colors: v })} />
        <TextInput label="Sizes (comma-separated)" value={values.sizes} onChange={(v) => setValues({ ...values, sizes: v })} />
        <TextInput label="Dispatch" value={values.dispatch} onChange={(v) => setValues({ ...values, dispatch: v })} placeholder="e.g. Within 3 days" />
        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Description</label>
          <textarea value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })}
            rows={3} className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={values.published} onChange={(e) => setValues({ ...values, published: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
          <span className="text-sm text-slate-700">Published (visible on the marketplace)</span>
        </label>

        {error && <div className="inline-flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={saving} className="rounded-xl bg-blue-600 hover:bg-blue-700">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Save Changes
          </Button>
        </div>
      </form>
    </ModalShell>
  )
}

function TextInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
    </div>
  )
}

/* ---------------- Confirm Delete (single OR bulk) ---------------- */

function ConfirmDeleteModal({ state, onClose, onConfirmSingle, onConfirmBulk }) {
  const [confirmText, setConfirmText] = useState('')
  useEffect(() => { if (state) setConfirmText('') }, [state])
  if (!state) return null
  const isBulk = state.mode === 'bulk'
  const canDelete = confirmText.trim().toUpperCase() === 'DELETE'

  return (
    <ModalShell open onClose={onClose}
      title={isBulk ? `Delete ${state.ids.length} Products?` : 'Delete Product'}
      subtitle={isBulk
        ? 'This will permanently remove the selected products from the platform.'
        : <>Permanently delete <span className="font-semibold text-slate-900">{state.name}</span>?</>}>
      <div className="space-y-4">
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-3 py-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>This is irreversible. Existing orders and invoices referencing these SKUs will remain unaffected.</div>
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">
            Type <span className="font-mono text-red-700 bg-red-50 px-1 rounded">DELETE</span> to confirm
          </label>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoFocus autoComplete="off"
            placeholder="DELETE"
            className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-100" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button disabled={!canDelete}
            onClick={() => isBulk ? onConfirmBulk() : onConfirmSingle(state.ids[0])}
            className={cn('rounded-xl', canDelete ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-300 cursor-not-allowed')}>
            <Trash2 className="h-4 w-4 mr-2" /> Delete {isBulk ? `${state.ids.length} Product${state.ids.length > 1 ? 's' : ''}` : 'Product'}
          </Button>
        </div>
      </div>
    </ModalShell>
  )
}

/* ---------------- Modal Shell ---------------- */

function ModalShell({ open, onClose, title, subtitle, children, large }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
          onClick={onClose}>
          <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className={cn('w-full bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 overflow-y-auto max-h-[90vh]',
              large ? 'max-w-2xl' : 'max-w-md')}>
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <div className="text-lg font-bold text-slate-900">{title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{subtitle}</div>
              </div>
              <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-slate-100 grid place-items-center text-slate-500"><X className="h-4 w-4" /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------------- Scheduled Export Modal ---------------- */

function ScheduleExportModal({ open, onClose, onFlash }) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState('')
  const [settings, setSettings] = useState(null)
  const [cron, setCron] = useState({})
  const [recipients, setRecipients] = useState('')
  const [format, setFormat] = useState('csv')
  const [enabled, setEnabled] = useState(true)
  const [scheduleLabel, setScheduleLabel] = useState('Daily at 8:00 PM IST')
  const [subjectPrefix, setSubjectPrefix] = useState('Procur — Daily Product Catalogue')

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch('/api/admin/products/scheduled-export', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          const s = d.settings || {}
          setSettings(s)
          setCron(d.cron || {})
          setRecipients((s.recipients || []).join(', '))
          setFormat(s.format || 'csv')
          setEnabled(s.enabled !== false)
          setScheduleLabel(s.scheduleLabel || 'Daily at 8:00 PM IST')
          setSubjectPrefix(s.subjectPrefix || 'Procur — Daily Product Catalogue')
        }
      })
      .finally(() => setLoading(false))
  }, [open])

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      window.prompt('Copy this value:', text)
    }
  }

  async function save() {
    if (saving) return
    setSaving(true)
    try {
      const res = await fetch('/api/admin/products/scheduled-export', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipients, format, enabled, scheduleLabel, subjectPrefix }),
      })
      const d = await res.json()
      if (!d.ok) { onFlash(d.error || 'Save failed.', 'error'); return }
      setSettings(d.settings)
      onFlash('Schedule settings saved.')
    } finally { setSaving(false) }
  }

  async function sendNow() {
    if (sending) return
    if (!confirm(`Send the product catalogue now to: ${recipients}?`)) return
    setSending(true)
    try {
      const res = await fetch('/api/admin/products/scheduled-export/send-now', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const d = await res.json()
      if (!d.ok) { onFlash(d.error || 'Send failed.', 'error'); return }
      onFlash(`Sent to ${(d.recipients || []).join(', ')} — ${d.count} product(s). Message ID: ${d.messageId?.slice(0, 12) || 'n/a'}…`)
      // Refresh settings to pick up new lastRun timestamp.
      const r2 = await fetch('/api/admin/products/scheduled-export', { credentials: 'include' })
      const d2 = await r2.json()
      if (d2.ok) setSettings(d2.settings)
    } finally { setSending(false) }
  }

  const lastRun = settings?.lastRun
  const cronUrl = cron?.url || ''

  return (
    <ModalShell open={open} onClose={onClose} large
      title={<span className="inline-flex items-center gap-2"><Clock className="h-5 w-5 text-blue-600" /> Scheduled Product Export</span>}
      subtitle="Auto-email the full product catalogue every day to your team.">
      {loading ? (
        <div className="py-12 grid place-items-center text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <div className="space-y-5">
          {/* Status card */}
          <div className={cn('rounded-2xl border p-4', enabled ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200')}>
            <div className="flex items-start gap-3">
              <div className={cn('h-10 w-10 rounded-xl grid place-items-center shrink-0', enabled ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white')}>
                <Zap className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-slate-900">
                  {enabled ? 'Auto-email is active' : 'Auto-email is paused'}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {enabled
                    ? `A CSV/XLSX of the entire catalogue is emailed on the cron schedule below.`
                    : `The cron endpoint will refuse to send until you re-enable this.`}
                </div>
                {lastRun && (
                  <div className={cn('mt-2 text-[11px] inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-semibold',
                    lastRun.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800')}>
                    {lastRun.ok ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                    Last run: {new Date(lastRun.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {lastRun.ok ? `${lastRun.rowCount} rows sent` : `Error — ${lastRun.error}`}
                  </div>
                )}
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                <span className="text-xs text-slate-700 font-semibold">Enabled</span>
              </label>
            </div>
          </div>

          {/* Recipients + format + schedule */}
          <div>
            <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500 inline-flex items-center gap-1">
              <Mail className="h-3 w-3" /> Recipients (one or more, comma-separated)
            </label>
            <textarea value={recipients} onChange={(e) => setRecipients(e.target.value)}
              rows={2} placeholder="e.g. d@procur.in, ops@procur.in"
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm font-mono focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            <div className="mt-1 text-[11px] text-slate-500">Max 10 addresses. Each will get the same email with the file attached.</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Format</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {['csv', 'xlsx'].map((f) => (
                  <button key={f} type="button" onClick={() => setFormat(f)}
                    className={cn('rounded-xl h-11 text-sm font-semibold border-2 inline-flex items-center justify-center gap-2 transition',
                      format === f ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-700 hover:border-slate-400')}>
                    {f === 'csv' ? <FileText className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4" />}
                    .{f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Schedule label (display only)</label>
              <input value={scheduleLabel} onChange={(e) => setScheduleLabel(e.target.value)}
                placeholder="Daily at 8:00 PM IST"
                className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Email subject prefix</label>
            <input value={subjectPrefix} onChange={(e) => setSubjectPrefix(e.target.value)}
              className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>

          {/* Cron setup instructions */}
          <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-4">
            <div className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" /> External cron setup (one-time)
            </div>
            <ol className="mt-2 space-y-2 text-xs text-slate-700 list-decimal pl-5">
              <li>Sign up (free) at <a href="https://cron-job.org" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">cron-job.org</a> or <a href="https://easycron.com" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">easycron.com</a>.</li>
              <li>Create a new job with URL <b>+ Bearer secret</b> shown below. Method: <b>GET</b> (or POST — both work).</li>
              <li>Set schedule to <b>0 20 * * *</b> (daily at 8:00 PM). Timezone: <b>Asia/Kolkata</b>.</li>
              <li>Save. That's it — the cron will hit this server every day and email the CSV.</li>
            </ol>

            <div className="mt-3 space-y-2">
              <FieldCopy label="URL" value={cronUrl} onCopy={() => copy(cronUrl, 'url')} copied={copied === 'url'} />
              <FieldCopy label="HTTP header (recommended)"
                value={`Authorization: Bearer ${cron?.secretPreview ? '••••••••' + cron.secretPreview.slice(-6) : '<CRON_SECRET from server .env>'}`}
                onCopy={() => copy('Authorization: Bearer <PASTE CRON_SECRET HERE>', 'auth')}
                copied={copied === 'auth'}
                mono />
              <div className="text-[11px] text-slate-500">
                {cron?.secretConfigured
                  ? <>Secret is configured on the server (preview: <code className="font-mono">{cron.secretPreview}</code>). Paste the FULL value from your server's <code>.env → CRON_SECRET</code> into cron-job.org's header field.</>
                  : <span className="text-red-700 font-semibold">⚠ CRON_SECRET is not set. Add it to your server <code>.env</code> and redeploy.</span>}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Close</Button>
            <Button type="button" onClick={sendNow} disabled={sending}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
              {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send test now
            </Button>
            <Button type="button" onClick={save} disabled={saving}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white">
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save settings
            </Button>
          </div>
        </div>
      )}
    </ModalShell>
  )
}

function FieldCopy({ label, value, onCopy, copied, mono }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">{label}</div>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
        <div className={cn('flex-1 min-w-0 truncate text-xs text-slate-800', mono && 'font-mono')}>
          {value || <span className="text-slate-400">—</span>}
        </div>
        <button onClick={onCopy}
          className={cn('shrink-0 inline-flex items-center gap-1 rounded-lg px-2 h-8 text-xs font-semibold',
            copied ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200')}>
          {copied ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
        </button>
      </div>
    </div>
  )
}

