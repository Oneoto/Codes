/**
 * CSV / XLSX parser for bulk product upload.
 * Accepts a File (from FormData) and returns { rows, errors }.
 *
 * SEC-107: Migrated from `xlsx@0.18.5` (deprecated on npm, prototype-pollution
 * CVE) to `exceljs` (actively maintained, no known critical CVEs) to eliminate
 * the vulnerability while still supporting untrusted user-uploaded workbooks.
 */
import Papa from 'papaparse'
import ExcelJS from 'exceljs'

const HEADERS = ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'images', 'dispatch', 'description']

function normaliseHeader(h) {
  return String(h || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '')
}
const HEADER_MAP = {
  name: 'name', productname: 'name',
  sku: 'sku', productcode: 'sku', code: 'sku',
  category: 'category',
  gender: 'gender',
  mrp: 'mrp', price: 'mrp', wholesaleprice: 'mrp',
  material: 'material',
  colors: 'colors', color: 'colors', availablecolors: 'colors',
  sizes: 'sizes', size: 'sizes', availablesizes: 'sizes',
  images: 'images', image: 'images', imageurl: 'images', imageurls: 'images',
  imagelink: 'images', imagelinks: 'images', photo: 'images', photos: 'images',
  productimages: 'images', productimage: 'images',
  dispatch: 'dispatch', leadtime: 'dispatch',
  description: 'description', desc: 'description',
}

function mapRow(raw) {
  const out = {}
  for (const [k, v] of Object.entries(raw)) {
    const norm = normaliseHeader(k)
    const target = HEADER_MAP[norm]
    if (target) out[target] = typeof v === 'string' ? v.trim() : v
  }
  return out
}

function validateRow(row, index) {
  const errs = []
  if (!row.name) errs.push('name is required')
  if (!row.category) errs.push('category is required')
  const mrp = Number(row.mrp)
  if (!Number.isFinite(mrp) || mrp <= 0) errs.push('mrp must be > 0')

  // Validate image URLs (optional, but if present must be http(s) URLs)
  if (row.images) {
    const urls = String(row.images).split(',').map((u) => u.trim()).filter(Boolean)
    if (urls.length > 5) errs.push('images: max 5 URLs allowed')
    for (const u of urls) {
      if (!/^https?:\/\/.+/i.test(u)) {
        errs.push(`images: "${u.slice(0, 40)}${u.length > 40 ? '…' : ''}" is not a valid http(s) URL`)
        break
      }
    }
  }
  return errs.length ? { row: index + 2, errors: errs } : null
}

export async function parseBulkFile(file) {
  const buf = Buffer.from(await file.arrayBuffer())
  const name = String(file.name || '').toLowerCase()
  let rawRows = []
  if (name.endsWith('.csv')) {
    const text = buf.toString('utf-8')
    const parsed = Papa.parse(text, { header: true, skipEmptyLines: true })
    rawRows = parsed.data || []
  } else if (name.endsWith('.xlsx')) {
    // SEC-107: read via exceljs (safer replacement for `xlsx`).
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf)
    const ws = wb.worksheets[0]
    if (!ws) throw new Error('The uploaded workbook is empty.')
    // exceljs uses 1-based indexing and pads row.values with a leading null.
    const headerRow = (ws.getRow(1).values || []).slice(1).map((h) => String(h ?? '').trim())
    ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return  // skip header
      const cells = (row.values || []).slice(1)
      const obj = {}
      headerRow.forEach((h, idx) => {
        if (!h) return
        let v = cells[idx]
        // Normalise ExcelJS's "rich text" / "hyperlink" / "formula result" objects
        // into plain strings so the downstream mapper doesn't blow up.
        if (v && typeof v === 'object') {
          if (typeof v.text === 'string') v = v.text
          else if (typeof v.result !== 'undefined') v = v.result
          else if (Array.isArray(v.richText)) v = v.richText.map((rt) => rt.text || '').join('')
          else if (v instanceof Date) v = v.toISOString()
          else v = String(v)
        }
        obj[h] = v == null ? '' : v
      })
      rawRows.push(obj)
    })
  } else if (name.endsWith('.xls')) {
    // Legacy BIFF .xls is not supported by exceljs. Ask the user to re-save
    // as .xlsx which every modern Excel/LibreOffice supports.
    throw new Error('Legacy .xls files are not supported. Please save as .xlsx and try again.')
  } else {
    throw new Error('Only .csv or .xlsx files are supported.')
  }

  const rows = []
  const errors = []
  rawRows.forEach((r, i) => {
    const mapped = mapRow(r)
    if (!mapped.name && !mapped.sku && !mapped.mrp) return   // skip blank lines
    const err = validateRow(mapped, i)
    if (err) errors.push(err)
    else rows.push(mapped)
  })
  return { rows, errors }
}

export function templateCsv() {
  // "images" column accepts up to 5 comma-separated public URLs (https://...).
  // Leave the field blank if you want to add photos later from the product editor.
  return [
    HEADERS.join(','),
    'Classic Runner,CLRUN-01,Sports Shoes,Men,599,Mesh + Rubber,"White, Black, Red","6, 7, 8, 9, 10","https://images.example.com/runner-1.jpg, https://images.example.com/runner-2.jpg",Within 3 days,Lightweight everyday running shoe',
    'Leather Derby,LDBY-02,Formal Shoes,Men,899,Genuine Leather,"Brown, Black","7, 8, 9, 10, 11","https://images.example.com/derby-1.jpg",Within 5 days,Classic derby for office and formal wear',
    'Kids Sneaker,KID-SNK-03,Kids Footwear,Unisex,349,PU + Rubber,"Blue, Pink, Green","1, 2, 3, 4, 5",,Within 3 days,Comfy kids sneaker with velcro strap',
  ].join('\n')
}
