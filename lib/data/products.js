/**
 * Product catalog — kept intentionally EMPTY.
 *
 * Historically this file exported 48 mock products used by the retailer
 * marketplace, product detail page, reports SKU-enrichment and the global
 * search bar.  The live application now serves real products via the
 * MongoDB `products` collection (through /api/products), so the mock
 * catalog has been removed to avoid mixing dummy inventory with real data.
 *
 * FILTER_OPTIONS is preserved because it powers the filter side-panel
 * (categories/materials/colors/sizes/etc.) which needs static option lists
 * even when no products are loaded.
 */
import { CATEGORIES } from './categories'

const MATERIALS = ['Leather', 'Synthetic', 'Canvas', 'Rubber', 'Mesh', 'Suede']
const COLORS    = ['Black', 'White', 'Brown', 'Blue', 'Red', 'Grey', 'Tan']
const SIZES     = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11']
const GENDERS   = ['Men', 'Women', 'Unisex', 'Kids']
const DISPATCH  = ['Within 3 days', '3-7 days', '7-15 days']
const STATES    = ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Delhi', 'Rajasthan', 'Tamil Nadu', 'Punjab']

/** No mock products — real inventory comes from /api/products (MongoDB). */
export const PRODUCTS = []

export const FILTER_OPTIONS = {
  categories: CATEGORIES.map((c) => c.name),
  manufacturers: [],        // populated from live inventory on the client
  states: STATES,
  materials: MATERIALS,
  colors: COLORS,
  sizes: SIZES,
  genders: GENDERS,
  dispatch: DISPATCH,
}

export const POPULAR_SEARCHES = [
  'sports shoes', 'leather formal', 'safety boots',
  'kids sneakers', 'rainy sandals', 'white canvas',
]
