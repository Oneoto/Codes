import CategoriesClient from './CategoriesClient'

export const metadata = {
  title: 'All Categories — Procur | B2B Footwear Marketplace',
  description:
    'Browse every wholesale footwear category on Procur — sports shoes, casual shoes, formal shoes, school shoes, sandals, slippers, boots, kids and women\u2019s footwear. Verified manufacturers, carton pricing, GST invoice.',
}

/**
 * /categories — index page listing every category.
 * (Previously only /categories/[slug] existed, so this URL 404'd even though
 * several pages link to it.)
 */
export default function CategoriesIndexPage() {
  return <CategoriesClient />
}
