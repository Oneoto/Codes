/**
 * CSV / XLSX parser for bulk product upload.
 * Accepts a File (from FormData) and returns { rows, errors }.
 */
import Papa from 'papaparse'
import * as XLSX from 'xlsx'

const HEADERS = ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'dispatch', 'description']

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
  } else if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const wb = XLSX.read(buf, { type: 'buffer' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    rawRows = XLSX.utils.sheet_to_json(ws, { defval: '' })
  } else {
    throw new Error('Only .csv, .xlsx or .xls files are supported.')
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
  return [
    HEADERS.join(','),
    'Classic Runner,CLRUN-01,Sports Shoes,Men,599,Mesh + Rubber,"White, Black, Red","6, 7, 8, 9, 10",Within 3 days,Lightweight everyday running shoe',
    'Leather Derby,LDBY-02,Formal Shoes,Men,899,Genuine Leather,"Brown, Black","7, 8, 9, 10, 11",Within 5 days,Classic derby for office and formal wear',
    'Kids Sneaker,KID-SNK-03,Kids Footwear,Unisex,349,PU + Rubber,"Blue, Pink, Green","1, 2, 3, 4, 5",Within 3 days,Comfy kids sneaker with velcro strap',
  ].join('\n')
}
