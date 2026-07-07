/** Mock product catalog powering the marketplace until real backend data lands. */
import { CATEGORIES } from './categories'

const MANUFACTURERS = [
  { id: 'agarwal', name: 'Agarwal Footwear',  location: 'Agra, UP',       verified: true },
  { id: 'sharma',  name: 'Sharma Industries', location: 'Kanpur, UP',     verified: true },
  { id: 'iqbal',   name: 'Iqbal Enterprises', location: 'Mumbai, MH',     verified: true },
  { id: 'kumar',   name: 'Kumar Traders',     location: 'Ludhiana, PB',   verified: false },
  { id: 'fashion', name: 'Fashion Feet',      location: 'Bengaluru, KA',  verified: true },
  { id: 'liberty', name: 'Liberty Wholesale', location: 'Delhi',          verified: true },
]
const MATERIALS = ['Leather', 'Synthetic', 'Canvas', 'Rubber', 'Mesh', 'Suede']
const COLORS    = ['Black', 'White', 'Brown', 'Blue', 'Red', 'Grey', 'Tan']
const SIZES     = ['UK 6','UK 7','UK 8','UK 9','UK 10','UK 11']
const GENDERS   = ['Men','Women','Unisex','Kids']
const DISPATCH  = ['Within 3 days','3-7 days','7-15 days']
const STATES    = ['Uttar Pradesh','Maharashtra','Karnataka','Delhi','Rajasthan','Tamil Nadu','Punjab']

function rand(arr, seed) { return arr[seed % arr.length] }
function pickMany(arr, n, seed) { const out=[]; for (let i=0;i<n;i++) out.push(arr[(seed+i*3) % arr.length]); return Array.from(new Set(out)) }

const PRODUCT_NAMES = [
  'Sports Runner Pro','Classic Oxford','Ladies Ballet Flat','Kids Sneaker Bounce','Formal Derby',
  'Trail Hiker 5000','Canvas Slip-On','School Uniform','Steel-Toe Guardian','Chelsea Boot',
  'Beach Slippers','Yoga Flat','Marathon Elite','Casual Loafer','Cricket Spike Pro',
  'Rainy Season Sandal','Diabetic Comfort','Bridal Wedge','Court Runner','Combat Boot'
]

export const PRODUCTS = Array.from({ length: 48 }).map((_, i) => {
  const cat = CATEGORIES[i % CATEGORIES.length]
  const mfg = MANUFACTURERS[i % MANUFACTURERS.length]
  const name = PRODUCT_NAMES[i % PRODUCT_NAMES.length] + (i > 19 ? ` v${Math.floor(i/20)+1}` : '')
  const mrp = 599 + ((i * 37) % 4000)
  const wholesale = Math.round(mrp * (0.42 + ((i % 5) * 0.06)))
  return {
    id: `SKU-${(1000 + i).toString().padStart(5,'0')}`,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    category: cat.name, categorySlug: cat.slug,
    image: cat.image,
    manufacturer: mfg,
    verified: mfg.verified,
    moq: [50, 100, 250, 500, 1000][i % 5],
    mrp,
    price: wholesale,
    discount: Math.round(((mrp - wholesale) / mrp) * 100),
    sizes: pickMany(SIZES, 4, i),
    material: rand(MATERIALS, i),
    colors: pickMany(COLORS, 3, i + 1),
    gender: rand(GENDERS, i),
    state: rand(STATES, i),
    rating: (3.6 + ((i * 13) % 15) / 10).toFixed(1),
    reviews: 12 + ((i * 7) % 240),
    dispatch: rand(DISPATCH, i),
    readyStock: i % 3 !== 0,
    createdAt: Date.now() - i * 86400 * 1000,
    sold: 100 + ((i * 17) % 900),
  }
})

export const FILTER_OPTIONS = {
  categories: CATEGORIES.map((c) => c.name),
  manufacturers: MANUFACTURERS.map((m) => m.name),
  states: STATES,
  materials: MATERIALS,
  colors: COLORS,
  sizes: SIZES,
  genders: GENDERS,
  dispatch: DISPATCH,
}

export const POPULAR_SEARCHES = ['sports shoes','leather formal','safety boots','kids sneakers','rainy sandals','white canvas']
