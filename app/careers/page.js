import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import CareersClient from '@/components/careers/CareersClient'
import { JOBS, COMPANY } from '@/components/careers/data'

const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
const PAGE_URL = `${SITE_URL.replace(/\/+$/, '')}/careers`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Careers at Procur | Join Oneoto India',
  description:
    'Explore career opportunities at Procur in business development, marketing and data science. Join us in building India\u2019s connected B2B commerce and logistics ecosystem.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Careers at Procur | Join Oneoto India',
    description:
      'Explore career opportunities at Procur in business development, marketing and data science.',
    url: PAGE_URL, siteName: 'Procur', locale: 'en_IN', type: 'website',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Careers',
}

function jobPostingJsonLd(job) {
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description:
      `<p>${job.description}</p>` +
      `<h4>Key Responsibilities</h4><ul>${job.responsibilities.map((r) => `<li>${r}</li>`).join('')}</ul>` +
      `<h4>Preferred Skills</h4><ul>${job.skills.map((r) => `<li>${r}</li>`).join('')}</ul>`,
    identifier: {
      '@type': 'PropertyValue',
      name: 'Procur',
      value: job.id,
    },
    datePosted: '2026-07-18',
    validThrough: '2027-07-18',
    employmentType: job.employmentTypeCode,
    industry: 'B2B Commerce, Warehousing and Logistics',
    hiringOrganization: {
      '@type': 'Organization',
      name: 'Oneoto India',
      alternateName: 'Procur',
      sameAs: SITE_URL,
      url: SITE_URL,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'SY. No. 73, Opposite Madhava Motors, Virgonagar Post, Hirandahalli',
        addressLocality: COMPANY.city,
        addressRegion:   COMPANY.region,
        postalCode:      COMPANY.postalCode,
        addressCountry:  'IN',
      },
    },
    applicantLocationRequirements: {
      '@type': 'Country',
      name: 'India',
    },
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: {
        '@type': 'QuantitativeValue',
        maxValue: job.compensationMax,
        unitText: 'YEAR',
      },
    },
    experienceRequirements: {
      '@type': 'OccupationalExperienceRequirements',
      monthsOfExperience: 36,
    },
    directApply: false,
    url: `${PAGE_URL}#${job.id}`,
  }
}

function buildJsonLd() {
  return [
    {
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: 'Careers at Procur',
      url: PAGE_URL,
      dateModified: '2026-07-18',
      publisher: { '@type': 'Organization', name: 'Oneoto India', alternateName: 'Procur', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',    item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Careers', item: PAGE_URL },
      ],
    },
    ...JOBS.map(jobPostingJsonLd),
  ]
}

export default function CareersPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />
      <Header />
      <CareersClient />
      {/* Crawlable SEO fallback */}
      <div className="sr-only" aria-hidden="true">
        <h2>Careers at Procur — {COMPANY.legalName}</h2>
        {JOBS.map((j) => (
          <section key={j.id} id={`sr-${j.id}`}>
            <h3>{j.title}</h3>
            <p>{j.description}</p>
            <p>Department: {j.department}. Experience: {j.experience}. Location: {j.location}. Employment: {j.employmentType}. Compensation: {j.compensation}.</p>
            <h4>Responsibilities</h4>
            <ul>{j.responsibilities.map((r, i) => <li key={i}>{r}</li>)}</ul>
            <h4>Preferred Skills</h4>
            <ul>{j.skills.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </section>
        ))}
      </div>
      <Footer />
    </>
  )
}
