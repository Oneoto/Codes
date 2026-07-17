'use client'
/**
 * Terms and Conditions - interactive UI.
 * Uses the shared <LegalPageShell /> so typography, TOC behaviour and widths
 * match /privacy-policy and /refund-policy exactly.
 */
import Link from 'next/link'
import LegalPageShell from '@/components/legal/LegalPageShell'
import { SECTIONS, INTRO, LAST_UPDATED, CONTACT } from './content'
import {
  Store, Handshake, Zap, ShieldCheck, Clock, Wallet,
  Mail, PhoneCall, MapPin, Receipt, FileText,
} from 'lucide-react'

const HIGHLIGHTS = [
  {
    Icon: Store, tone: 'blue', badge: 'B2B First',
    title: 'Primarily a B2B marketplace',
    body: 'Procur mainly serves manufacturers, sellers, retailers and brands transacting for business use.',
  },
  {
    Icon: Handshake, tone: 'emerald', badge: 'Marketplace Model',
    title: 'Seller-to-buyer contracts',
    body: 'For marketplace orders, the sale contract is generally between the third-party seller and the buyer.',
  },
  {
    Icon: Zap, tone: 'amber', badge: '30-Min Target',
    title: 'Qyuick delivery is conditional',
    body: 'Qyuick 30-minute delivery is subject to eligibility, operating hours and prevailing conditions.',
  },
]

function ContactCard() {
  const g = CONTACT
  return (
    <div className="mt-6 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 md:p-7 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center shadow-lg">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-blue-700">
            Grievance Officer & Legal Contact
          </div>
          <h3 className="mt-2 text-xl md:text-2xl font-bold text-slate-900">{g.name}</h3>
          <div className="mt-1 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{g.role}</span>
          </div>
          <div className="mt-1 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{g.legalName}</span>
            <span className="text-slate-400"> · </span>
            Operating brand: <span className="font-semibold">{g.brand}</span>
          </div>
        </div>
      </div>
      <dl className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <Row Icon={Receipt}   label="GSTIN"><span className="font-mono tracking-wide text-slate-900">{g.gstin}</span></Row>
        <Row Icon={Mail}      label="Email"><a href={`mailto:${g.email}`} className="font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">{g.email}</a></Row>
        <Row Icon={PhoneCall} label="Phone / WhatsApp"><a href={`tel:${g.phone.replace(/\s+/g,'')}`} className="font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">{g.phone}</a></Row>
        <Row Icon={Clock}     label="Response hours"><span className="text-slate-800">{g.hours}</span></Row>
        <div className="sm:col-span-2">
          <Row Icon={MapPin} label="Address"><span className="text-slate-800">{g.address}</span></Row>
        </div>
      </dl>
    </div>
  )
}

function Row({ Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 h-8 w-8 rounded-lg bg-white border border-slate-200 grid place-items-center">
        <Icon className="h-4 w-4 text-blue-600" />
      </div>
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words">{children}</dd>
      </div>
    </div>
  )
}

function RelatedLinks() {
  const LINKS = [
    { href: '/privacy-policy', label: 'Privacy Policy',                  desc: 'How Procur handles personal and business information.' },
    { href: '/refund-policy',  label: 'Refund, Return & Cancellation',   desc: 'Refund windows, eligibility and reporting periods.' },
    { href: '/delivery-time',  label: 'Delivery Time Policy',            desc: 'Delivery estimates, Qyuick eligibility and exceptions.' },
  ]
  return (
    <div className="mt-10">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3">
        <FileText className="h-3.5 w-3.5 text-blue-600" /> Related policies
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition"
          >
            <div className="font-semibold text-slate-900 group-hover:text-blue-700">{l.label}</div>
            <div className="mt-1 text-xs text-slate-500 leading-relaxed">{l.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function TermsClient() {
  // Attach the ContactCard as trailing content inside the final section.
  const sectionsWithCard = SECTIONS.map((s) =>
    s.id === 'grievance-officer' ? { ...s, trailing: <ContactCard /> } : s
  )
  return (
    <LegalPageShell
      mainId="terms"
      badgeLabel="Legal · Terms of Service"
      title="Terms and Conditions"
      subtitle="The rules that govern your use of the Procur marketplace and Procur services."
      breadcrumbLabel="Terms and Conditions"
      lastUpdated={LAST_UPDATED}
      intro={INTRO}
      highlights={HIGHLIGHTS}
      sections={sectionsWithCard}
      trailing={<RelatedLinks />}
    />
  )
}
