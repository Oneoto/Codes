/**
 * Next.js App Router sitemap.
 * https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */
const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'

export default function sitemap() {
  const now = new Date().toISOString()
  const routes = [
    { url: '/',                 priority: 1.00, changeFrequency: 'daily'   },
    { url: '/about',            priority: 0.80, changeFrequency: 'monthly' },
    { url: '/warehouse',        priority: 0.80, changeFrequency: 'monthly' },
    { url: '/procur-express',   priority: 0.80, changeFrequency: 'monthly' },
    { url: '/creator-connect',  priority: 0.80, changeFrequency: 'monthly' },
    { url: '/login',            priority: 0.60, changeFrequency: 'yearly'  },
    { url: '/get-started',      priority: 0.70, changeFrequency: 'yearly'  },
    { url: '/careers',          priority: 0.70, changeFrequency: 'weekly'  },
    { url: '/community',        priority: 0.70, changeFrequency: 'weekly'  },
    { url: '/status',           priority: 0.30, changeFrequency: 'always'  },
    { url: '/forgot-password',  priority: 0.30, changeFrequency: 'yearly'  },
    { url: '/privacy-policy',   priority: 0.40, changeFrequency: 'yearly', lastModified: '2026-07-18T00:00:00.000Z' },
    { url: '/refund-policy',    priority: 0.40, changeFrequency: 'yearly', lastModified: '2026-07-18T00:00:00.000Z' },
    { url: '/terms-and-conditions', priority: 0.40, changeFrequency: 'yearly', lastModified: '2026-07-18T00:00:00.000Z' },
  ]
  return routes.map((r) => ({
    url: `${SITE_URL.replace(/\/+$/, '')}${r.url}`,
    lastModified: r.lastModified || now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }))
}
