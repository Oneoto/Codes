'use client'
/**
 * Refund, Return and Cancellation Policy - interactive UI.
 * Uses the shared <LegalPageShell /> so typography, TOC behaviour and widths
 * match /privacy-policy exactly.
 */
import LegalPageShell from '@/components/legal/LegalPageShell'
import { SECTIONS, INTRO, LAST_UPDATED, CONTACT } from './content'
import { Clock, ShieldCheck, Wallet, Mail, PhoneCall, MapPin, Receipt, Building2 } from 'lucide-react'

const HIGHLIGHTS = [
  {
    Icon: Clock, tone: 'amber', badge: '48 Hours',
    title: 'Report visible issues fast',
    body: 'Visible damage, shortages or incorrect deliveries must be reported within 48 hours of recorded delivery.',
  },
  {
    Icon: ShieldCheck, tone: 'blue', badge: '7 Days',
    title: 'Hidden defects window',
    body: 'Hidden manufacturing defects must be reported within 7 calendar days of delivery.',
  },
  {
    Icon: Wallet, tone: 'emerald', badge: '7 Business Days',
    title: 'Refund processing time',
    body: 'Approved refunds are normally initiated within 7 business days after successful return inspection.',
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
            Request a Return or Refund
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
        <Row Icon={Clock}     label="Support hours"><span className="text-slate-800">{g.hours}</span></Row>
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

export default function RefundPolicyClient() {
  // Attach the ContactCard as trailing content inside section 21 (How to Request)
  const sectionsWithCard = SECTIONS.map((s) =>
    s.id === 'how-to-request' ? { ...s, trailing: <ContactCard /> } : s
  )
  return (
    <LegalPageShell
      mainId="refund-policy"
      badgeLabel="Legal · Refunds, Returns & Cancellations"
      title="Refund, Return and Cancellation Policy"
      breadcrumbLabel="Refund Policy"
      lastUpdated={LAST_UPDATED}
      intro={INTRO}
      highlights={HIGHLIGHTS}
      sections={sectionsWithCard}
    />
  )
}
