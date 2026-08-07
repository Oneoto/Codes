/**
 * Shared product-export builder.
 *
 * Used by BOTH the interactive admin download (GET /api/admin/products/export)
 * AND the scheduled cron endpoint (POST /api/cron/products-export) so the two
 * always emit identical row shapes / columns.
 */
import { listAllProductsAdmin } from '@/lib/admin/admin-service'

const HEADERS = [
  'SKU', 'Name', 'Category', 'CategorySlug', 'Gender', 'Material',
  'BasePrice', 'RetailerPrice', 'PayoutPrice', 'Stock', 'OutOfStock',
  'Published', 'Status', 'Manufacturer', 'ManufacturerCity',
  'Colors', 'Sizes', 'PairsPerCarton', 'MOQ', 'SizeDistribution',
  'Images', 'Description', 'Slug', 'ShareURL', 'CreatedAt', 'UpdatedAt',
]

export function productRowsFromProducts(products, origin = '') {
  return products.map((p) => ({
    SKU:               p.sku || '',
    Name:              p.name || '',
    Category:          p.category || '',
    CategorySlug:      p.categorySlug || '',
    Gender:            p.gender || '',
    Material:          p.material || '',
    BasePrice:         Number(p.basePrice ?? p.mrp ?? 0),
    RetailerPrice:     Number(p.retailerPrice ?? 0),
    PayoutPrice:       Number(p.payoutPrice ?? 0),
    Stock:             p.stock == null ? '' : Number(p.stock),
    OutOfStock:        p.outOfStock ? 'Yes' : 'No',
    Published:         p.published !== false ? 'Yes' : 'No',
    Status:            p.status || '',
    Manufacturer:      p.manufacturer?.name || '',
    ManufacturerCity:  p.manufacturer?.location || '',
    Colors:            Array.isArray(p.colors) ? p.colors.join(', ') : (p.colors || ''),
    Sizes:             Array.isArray(p.sizes)  ? p.sizes.join(', ')  : (p.sizes  || ''),
    PairsPerCarton:    Number(p.pairsPerCarton || 16),
    MOQ:               Number(p.moq || 0),
    SizeDistribution:  p.sizeDistribution ? Object.entries(p.sizeDistribution).map(([s, n]) => `${s}:${n}`).join(', ') : '',
    Images:            Array.isArray(p.images) ? p.images.join(' | ') : '',
    Description:       p.description || '',
    Slug:              p.slug || '',
    ShareURL:          origin ? `${origin}/p/${p.slug || p.id}` : `/p/${p.slug || p.id}`,
    CreatedAt:         p.createdAt || '',
    UpdatedAt:         p.updatedAt || '',
  }))
}

/** UTF-8 BOM + comma-separated CSV. Compatible with Excel + Google Sheets. */
export function rowsToCsv(rows) {
  const esc = (v) => {
    if (v == null) return ''
    const s = String(v)
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const headers = rows[0] ? Object.keys(rows[0]) : HEADERS
  const lines = ['\uFEFF' + headers.join(',')]
  for (const r of rows) lines.push(headers.map((h) => esc(r[h])).join(','))
  return lines.join('\n')
}

/** Build an XLSX workbook Buffer for the given rows. */
export async function rowsToXlsxBuffer(rows) {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Procur Super Admin'
  wb.created = new Date()
  const ws = wb.addWorksheet('Products')
  const headers = rows[0] ? Object.keys(rows[0]) : HEADERS
  ws.columns = headers.map((h) => ({
    header: h,
    key:    h,
    width:  h === 'Description' ? 40 : ((h === 'ShareURL' || h === 'Images') ? 50 : 18),
  }))
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  for (const r of rows) ws.addRow(r)
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } }
  return await wb.xlsx.writeBuffer()
}

/** Fetch products + build rows in one call. `origin` is used for ShareURL. */
export async function buildProductExportRows({ q = '', category = '', ids = [], origin = '' } = {}) {
  let products = await listAllProductsAdmin({ q, category, limit: 20000 })
  if (Array.isArray(ids) && ids.length > 0) {
    const set = new Set(ids.map(String))
    products = products.filter((p) => set.has(String(p.id)))
  }
  return productRowsFromProducts(products, origin)
}
