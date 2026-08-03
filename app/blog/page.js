import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import BlogClient from './BlogClient'
import { BLOG_POSTS, BLOG_CATEGORIES } from '@/lib/data/blog-posts'

/**
 * /blog — Procur editorial landing page.
 *
 * Renders the site-wide Header + Footer around a client component that owns
 * search + category filtering. Post data currently lives in
 * `/lib/data/blog-posts.js` and can be swapped for a CMS fetch later without
 * touching the UI.
 */
export const metadata = {
  title: 'Blog — Procur',
  description: 'Industry insights, manufacturer stories, retailer playbooks, and product trends for India’s B2B footwear market.',
  openGraph: {
    title: 'Procur Blog',
    description: 'Industry insights, manufacturer stories, and retailer playbooks for India’s B2B footwear market.',
    type: 'website',
  },
}

export default function BlogIndexPage() {
  return (
    <>
      <Header />
      <BlogClient posts={BLOG_POSTS} categories={BLOG_CATEGORIES} />
      <Footer />
    </>
  )
}
