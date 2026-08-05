/**
 * GET /api/seller/orders/[id]/packing-slip
 * ----------------------------------------
 * Returns a printable HTML packing slip for a single seller sub-order.
 * The manufacturer opens this in a new tab and uses the browser's
 * "Save as PDF" / "Print" to hand it over to the warehouse team.
 *
 * We deliberately avoid a heavy PDF library — a well-designed printable
 * HTML page renders identically across Chrome, Safari and Firefox and
 * doesn't add megabytes of dependencies.
 *
 * SECURITY: Only accessible to (a) the manufacturer who owns the
 * sub-order, and (b) any admin / sub-admin (logistics team).
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { adminGetSellerOrder } from '@/lib/orders/seller-orders-service'
import { isAdmin } from '@/lib/auth/authz'

function html(body, status = 200) {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  })
}
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]) }
function currency(n) { return '₹' + Number(n || 0).toLocaleString('en-IN') }

export async function GET(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s) return html('<h1>Not authenticated.</h1>', 401)

  const { id } = await params

  // Load the order using an admin-privileged read, then enforce ownership
  // ourselves so the same code path works for admin + manufacturer + sub-admin.
  const order = await adminGetSellerOrder(id)
  if (!order) return html('<h1>Order not found.</h1>', 404)
  const canView = isAdmin(s) || (s.role === 'manufacturer' && order.manufacturerId === s.userId)
  if (!canView) return html('<h1>Forbidden.</h1>', 403)

  const items = order.items || []
  // Compute the union of every size that appears across items so we can
  // render a single grid.
  const sizeUnion = []
  const seen = new Set()
  for (const it of items) {
    const bd = it.sizeBreakdown && typeof it.sizeBreakdown === 'object' ? it.sizeBreakdown : {}
    for (const s of Object.keys(bd)) if (!seen.has(s)) { seen.add(s); sizeUnion.push(s) }
  }
  // Try to sort numerically (UK sizes) so 6, 7, 8, 9, 10 render in order.
  sizeUnion.sort((a, b) => (Number(a) || 0) - (Number(b) || 0))

  const totalPairs = items.reduce((n, it) => n + (Number(it.quantity) || 0), 0)
  const totalCartons = items.reduce((n, it) => {
    const ppc = Number(it.pairsPerCarton) || 0
    if (!ppc) return n
    return n + Math.ceil((Number(it.quantity) || 0) / ppc)
  }, 0)

  const a = order.address || {}

  const rowsHtml = items.map((it) => {
    const bd = it.sizeBreakdown && typeof it.sizeBreakdown === 'object' ? it.sizeBreakdown : {}
    const ppc = Number(it.pairsPerCarton) || 0
    const cartons = ppc ? Math.ceil((Number(it.quantity) || 0) / ppc) : 0
    return `
      <tr>
        <td class="lead">
          <div class="pname">${esc(it.name)}</div>
          <div class="psub">SKU: <span class="mono">${esc(it.sku)}</span>${it.color ? ` · ${esc(it.color)}` : ''}</div>
        </td>
        ${sizeUnion.map((s) => `<td class="c">${bd[s] ? `<span class="chip">${bd[s]}</span>` : '<span class="muted">—</span>'}</td>`).join('')}
        <td class="c bold">${it.quantity}</td>
        <td class="c">${ppc ? `<span class="ctnbadge">${cartons} <small>× ${ppc}</small></span>` : '—'}</td>
      </tr>`
  }).join('')

  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
  })

  const body = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Packing Slip · ${esc(order.sellerOrderNumber)} · Procur</title>
<style>
  :root {
    --ink: #0f172a; --sub: #64748b; --muted: #94a3b8; --line: #e2e8f0;
    --brand: #2563eb; --brand-bg: #eff6ff;
    --accent: #0284c7;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, system-ui, sans-serif; color: var(--ink); background: #f8fafc; padding: 24px; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 32px; box-shadow: 0 4px 24px rgba(15, 23, 42, 0.05); }
  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding-bottom: 20px; border-bottom: 2px solid var(--line); }
  .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; color: var(--brand); }
  .brand small { display: block; color: var(--sub); font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; margin-top: 2px; }
  .title { text-align: right; }
  .title h1 { margin: 0; font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: var(--sub); }
  .title .no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 16px; font-weight: 700; margin-top: 4px; color: var(--ink); }
  .title .parent { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--muted); }
  .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 20px 0 24px; }
  .meta .b { border: 1px solid var(--line); border-radius: 10px; padding: 12px; background: #fafafa; }
  .meta h4 { margin: 0 0 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: var(--sub); }
  .meta .v { font-weight: 600; color: var(--ink); font-size: 13px; }
  .meta .sub { color: var(--sub); font-size: 11px; margin-top: 2px; line-height: 1.35; }
  h2 { margin: 22px 0 8px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--sub); font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  thead th { text-align: left; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--sub); border-bottom: 2px solid var(--line); padding: 10px 8px; background: #f8fafc; }
  thead th.c { text-align: center; }
  tbody td { border-bottom: 1px solid var(--line); padding: 10px 8px; vertical-align: top; }
  tbody td.c { text-align: center; }
  tbody td.lead { min-width: 180px; }
  .pname { font-weight: 700; color: var(--ink); }
  .psub  { font-size: 11px; color: var(--sub); margin-top: 2px; }
  .mono  { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .chip  { display: inline-block; min-width: 28px; padding: 2px 6px; background: var(--brand-bg); color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 6px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .ctnbadge { display: inline-block; padding: 2px 8px; background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; border-radius: 999px; font-weight: 700; }
  .ctnbadge small { color: #64748b; font-weight: 500; }
  .muted { color: var(--muted); }
  .bold  { font-weight: 700; }
  .totals { margin-top: 16px; display: flex; justify-content: flex-end; }
  .totals table { width: auto; min-width: 260px; }
  .totals td { padding: 6px 12px; border: none; }
  .totals tr.grand td { border-top: 2px solid var(--ink); font-weight: 800; padding-top: 10px; font-size: 15px; }
  .foot { margin-top: 30px; padding-top: 16px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
  .sign { border-top: 1px dashed var(--muted); padding-top: 6px; text-align: center; min-width: 220px; font-size: 11px; color: var(--sub); }
  .noprint { position: fixed; top: 16px; right: 16px; display: flex; gap: 8px; z-index: 10; }
  .btn { background: var(--brand); color: #fff; border: 0; border-radius: 10px; padding: 9px 14px; font-weight: 600; font-size: 13px; cursor: pointer; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35); }
  .btn.secondary { background: #fff; color: var(--ink); border: 1px solid var(--line); box-shadow: none; }
  @media print {
    body { background: #fff; padding: 0; }
    .sheet { border: none; box-shadow: none; border-radius: 0; padding: 20px; }
    .noprint { display: none !important; }
  }
</style>
</head>
<body>
  <div class="noprint">
    <button class="btn secondary" onclick="window.close()">Close</button>
    <button class="btn" onclick="window.print()">🖨️  Print / Save PDF</button>
  </div>

  <div class="sheet">
    <div class="head">
      <div class="brand">PROCUR<small>Packing Slip</small></div>
      <div class="title">
        <h1>Sub-Order</h1>
        <div class="no">${esc(order.sellerOrderNumber)}</div>
        <div class="parent">Parent · ${esc(order.parentOrderNumber || '—')}</div>
      </div>
    </div>

    <div class="meta">
      <div class="b">
        <h4>Manufacturer</h4>
        <div class="v">${esc(order.manufacturerName || '—')}</div>
        <div class="sub">${esc(order.manufacturerCode || '')}</div>
      </div>
      <div class="b">
        <h4>Ship to</h4>
        <div class="v">${esc(a.fullName || order.retailerName || '—')}</div>
        <div class="sub">
          ${esc(a.address || '')}${a.city ? '<br>' + esc(a.city) : ''}${a.state ? ', ' + esc(a.state) : ''}
          ${a.pincode ? ' — ' + esc(a.pincode) : ''}
          ${a.mobile ? '<br>📞 ' + esc(a.mobile) : ''}
        </div>
      </div>
      <div class="b">
        <h4>Order Placed</h4>
        <div class="v">${esc(new Date(order.createdAt || order.updatedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }))}</div>
        <div class="sub">Status: <b>${esc((order.status || '').replace(/_/g, ' '))}</b></div>
        ${order.logistics?.provider ? `<div class="sub" style="margin-top:4px;">Courier: ${esc(order.logistics.provider)}${order.logistics.trackingNumber ? ` · <span class="mono">${esc(order.logistics.trackingNumber)}</span>` : ''}</div>` : ''}
      </div>
    </div>

    <h2>Pack these pairs</h2>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          ${sizeUnion.map((s) => `<th class="c">${esc(s)}</th>`).join('')}
          <th class="c">Total pairs</th>
          <th class="c">Cartons</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || `<tr><td colspan="${sizeUnion.length + 3}" style="text-align:center;color:#94a3b8;padding:20px;">This order has no items with size breakdown.</td></tr>`}
      </tbody>
    </table>

    <div class="totals">
      <table>
        <tr><td class="muted">Total pairs</td><td class="bold" style="text-align:right;">${totalPairs}</td></tr>
        <tr><td class="muted">Total cartons</td><td class="bold" style="text-align:right;">${totalCartons}</td></tr>
        <tr class="grand"><td>Sub-order value</td><td style="text-align:right;">${esc(currency(order.retailerSubtotal ?? order.subtotal))}</td></tr>
      </table>
    </div>

    <div class="foot">
      <div class="sub" style="font-size:11px;color:var(--sub);line-height:1.5;">
        Generated ${esc(generatedAt)} IST · Procur B2B Marketplace · procur.in<br>
        This packing slip is not an invoice. GST invoice is emailed separately to the retailer.
      </div>
      <div class="sign">Packed &amp; verified by</div>
    </div>
  </div>

  <script>
    // Auto-focus the print dialog when opened via the "Print" link on the
    // manufacturer's order card (uses ?print=1). The user can also click
    // the button in the top-right if they missed it.
    (function () {
      var params = new URLSearchParams(location.search)
      if (params.get('print') === '1') {
        setTimeout(function () { window.print() }, 250)
      }
    })()
  </script>
</body>
</html>`
  return html(body)
}
