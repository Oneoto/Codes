/**
 * Sections data for the Procur Privacy Policy page.
 * Kept in a separate module so both the server page (SEO fallback) and
 * the interactive client component can import the same source of truth.
 * Every section carries a stable `id` used by the table of contents.
 */

export const LAST_UPDATED = '18 July 2026'

export const INTRO = [
  'This Privacy Policy explains how Oneoto India, operating under the brand name “Procur” (“Procur”, “we”, “us” or “our”), collects, uses, stores, shares and protects information when you access or use our website, applications, B2B marketplace, warehousing, fulfilment, logistics, Qyuick delivery, Creator Connect or related services.',
  'By accessing or using Procur, you acknowledge that you have read and understood this Privacy Policy.',
]

/**
 * Blocks:
 *   { kind: 'p', text }              -> paragraph
 *   { kind: 'ul', items: [...] }     -> plain bullet list
 *   { kind: 'group', label, items }  -> sub-heading (H3) followed by bullets
 *   { kind: 'note', text }           -> callout / soft box
 */
export const SECTIONS = [
  {
    id: 'information-we-collect',
    number: '1',
    title: 'Information We Collect',
    blocks: [
      { kind: 'p', text: 'We may collect the following categories of information:' },
      { kind: 'group', label: 'A. Personal and contact information', items: [
        'Full name', 'Mobile number', 'Email address',
        'Billing, pickup and delivery addresses', 'Authorised representative details',
      ] },
      { kind: 'group', label: 'B. Business and verification information', items: [
        'Business or company name', 'Business type and registration information',
        'GSTIN, PAN and applicable licences', 'Identity, address and KYC documents',
        'Bank account and payout information',
        'Manufacturer, retailer, brand, warehouse or creator profile information',
      ] },
      { kind: 'group', label: 'C. Transaction and operational information', items: [
        'Product listings, prices and inventory',
        'Orders, invoices, payments and refunds',
        'Warehouse intake, storage and fulfilment records',
        'Pickup, shipment, return and delivery details',
        'Customer-support conversations, complaints and feedback',
      ] },
      { kind: 'group', label: 'D. Technical and usage information', items: [
        'IP address', 'Browser and device type', 'Operating system', 'Login activity',
        'Pages visited and features used', 'Cookies and similar technologies',
        'Approximate or precise location where required for pickup or delivery',
      ] },
      { kind: 'group', label: 'E. Information received from other parties', items: [] },
      { kind: 'p', text: 'We may receive relevant information from manufacturers, sellers, retailers, brands, creators, logistics providers, warehouses, payment gateways, communication providers and other authorised service providers.' },
      { kind: 'note', text: 'Payment card, UPI and banking credentials may be processed directly by authorised payment providers. Procur does not ordinarily store complete card credentials, UPI PINs or banking authentication information.' },
    ],
  },
  {
    id: 'how-we-use',
    number: '2',
    title: 'How We Use Information',
    blocks: [
      { kind: 'p', text: 'We may use collected information to:' },
      { kind: 'ul', items: [
        'Create, verify and manage user accounts.',
        'Verify manufacturers, sellers, retailers, brands and creators.',
        'Process orders, payments, invoices, payouts, cancellations and refunds.',
        'Provide warehousing, inventory, packing and fulfilment services.',
        'Coordinate pickups, shipments, returns and Qyuick deliveries.',
        'Send order status, payment, inventory and stock notifications.',
        'Provide product recommendations and personalise marketplace experiences.',
        'Respond to questions, complaints and support requests.',
        'Detect fraud, misuse, unauthorised activity and security threats.',
        'Improve the functionality, reliability and security of Procur.',
        'Conduct analytics and prepare business reports.',
        'Comply with accounting, tax, regulatory and legal obligations.',
        'Send marketing communications where permitted.',
      ] },
    ],
  },
  {
    id: 'consent',
    number: '3',
    title: 'Consent and Lawful Processing',
    blocks: [
      { kind: 'p', text: 'We process information based on consent, contractual necessity, compliance with legal obligations, legitimate business purposes and other grounds permitted under applicable Indian law.' },
      { kind: 'p', text: 'Where processing is based on consent, you may withdraw your consent by contacting us. Withdrawal will not affect processing completed before the consent was withdrawn.' },
      { kind: 'p', text: 'Some information is essential for account verification, order processing, payments, fulfilment or delivery. If you do not provide this information or withdraw necessary consent, we may be unable to provide the relevant service.' },
    ],
  },
  {
    id: 'how-we-share',
    number: '4',
    title: 'How We Share Information',
    blocks: [
      { kind: 'p', text: 'We may share information with:' },
      { kind: 'ul', items: [
        'Manufacturers, sellers, retailers and brands involved in a transaction.',
        'Warehouse operators, delivery partners and logistics providers.',
        'Payment gateways, banks and payout providers.',
        'Cloud, analytics, communication, customer-support and security providers.',
        'Auditors, insurers, lawyers and professional advisers.',
        'Government authorities, regulators and law-enforcement agencies when required by law.',
        'A successor or acquiring organisation in connection with a merger, acquisition, restructuring or transfer of business.',
      ] },
      { kind: 'p', text: 'Marketplace participants receiving personal information may use it only to complete the relevant transaction, provide an authorised service or fulfil a legal obligation.' },
      { kind: 'note', text: 'Procur does not sell personal information in exchange for money.' },
    ],
  },
  {
    id: 'cookies',
    number: '5',
    title: 'Cookies and Tracking Technologies',
    blocks: [
      { kind: 'p', text: 'Procur may use cookies, pixels, SDKs and similar technologies to:' },
      { kind: 'ul', items: [
        'Keep users signed in.',
        'Remember preferences.',
        'Maintain platform security.',
        'Measure website and application performance.',
        'Understand how services are used.',
        'Prevent fraudulent activity.',
        'Personalise content and communications.',
      ] },
      { kind: 'p', text: 'Users may manage cookies through their browser settings. Disabling essential cookies may prevent certain parts of the platform from functioning correctly.' },
    ],
  },
  {
    id: 'retention',
    number: '6',
    title: 'Data Storage and Retention',
    blocks: [
      { kind: 'p', text: 'We retain information only for as long as reasonably necessary to:' },
      { kind: 'ul', items: [
        'Provide the requested services.',
        'Maintain account and transaction records.',
        'Complete payments, refunds and settlements.',
        'Resolve complaints and disputes.',
        'Detect and prevent fraud.',
        'Exercise or defend legal claims.',
        'Meet tax, accounting and regulatory requirements.',
      ] },
      { kind: 'p', text: 'Information may be securely deleted or anonymised when it is no longer required, subject to applicable legal and contractual retention obligations.' },
    ],
  },
  {
    id: 'security',
    number: '7',
    title: 'Information Security',
    blocks: [
      { kind: 'p', text: 'Procur uses reasonable administrative, organisational and technical safeguards designed to protect information from unauthorised access, loss, misuse, alteration or disclosure.' },
      { kind: 'p', text: 'However, no internet transmission, electronic storage system or security method is completely secure. Procur cannot guarantee absolute security.' },
      { kind: 'p', text: 'Users are responsible for protecting their passwords, OTPs, devices and account credentials. Users must immediately inform Procur if they suspect unauthorised account access.' },
    ],
  },
  {
    id: 'user-rights',
    number: '8',
    title: 'User Rights',
    blocks: [
      { kind: 'p', text: 'Subject to applicable law, users may request:' },
      { kind: 'ul', items: [
        'Access to information associated with their account.',
        'Correction or updating of inaccurate or incomplete information.',
        'Deletion of information that is no longer required.',
        'Withdrawal of consent where processing is based on consent.',
        'Information about how a privacy grievance has been handled.',
        'Closure of their Procur account.',
      ] },
      { kind: 'p', text: 'We may verify the identity of the requester before processing a request.' },
      { kind: 'p', text: 'Some information may be retained where required for legal compliance, accounting, fraud prevention, dispute resolution or enforcement of agreements.' },
    ],
  },
  {
    id: 'communications',
    number: '9',
    title: 'Communications',
    blocks: [
      { kind: 'p', text: 'Procur may send necessary transactional communications relating to:' },
      { kind: 'ul', items: [
        'Account verification', 'Orders and payments', 'Inventory and fulfilment',
        'Pickups and deliveries', 'Returns and refunds', 'Security and policy updates',
      ] },
      { kind: 'p', text: 'Users may opt out of promotional emails or messages by using the unsubscribe option or contacting Procur. Opting out of marketing communications will not stop essential transactional communications.' },
    ],
  },
  {
    id: 'location',
    number: '10',
    title: 'Location Information',
    blocks: [
      { kind: 'p', text: 'Location information may be collected or processed when necessary to:' },
      { kind: 'ul', items: [
        'Confirm a pickup or delivery address.',
        'Assign a delivery partner.',
        'Track an active shipment.',
        'Estimate delivery time.',
        'Improve route planning and delivery safety.',
      ] },
      { kind: 'p', text: 'Location access may be disabled through device settings, but doing so may affect location-dependent services.' },
    ],
  },
  {
    id: 'third-party',
    number: '11',
    title: 'Third-Party Links and Services',
    blocks: [
      { kind: 'p', text: 'The Procur platform may contain links to or integrations with third-party websites, applications or services.' },
      { kind: 'p', text: 'Third-party services operate under their own terms and privacy policies. Procur is not responsible for the privacy practices, security or content of services outside its reasonable control.' },
    ],
  },
  {
    id: 'children',
    number: '12',
    title: 'Children’s Privacy',
    blocks: [
      { kind: 'p', text: 'Procur is a business-focused platform intended for users who are at least 18 years old and legally competent to enter into a contract.' },
      { kind: 'p', text: 'We do not knowingly collect personal information from children. If we learn that a child has submitted personal information, we will take reasonable steps to remove it, subject to applicable law.' },
    ],
  },
  {
    id: 'business-transfers',
    number: '13',
    title: 'Business Transfers',
    blocks: [
      { kind: 'p', text: 'If Oneoto India or Procur is involved in a merger, acquisition, restructuring, financing, sale of assets or transfer of business, information may be transferred as part of that transaction.' },
      { kind: 'p', text: 'The receiving organisation will be required to process the transferred information in accordance with applicable law.' },
    ],
  },
  {
    id: 'changes',
    number: '14',
    title: 'Changes to This Privacy Policy',
    blocks: [
      { kind: 'p', text: 'We may update this Privacy Policy to reflect changes in our services, technology, business operations or legal obligations.' },
      { kind: 'p', text: 'The revised version will be published on this page with a new “Last updated” date. Material changes may also be communicated through the platform, email, SMS or other appropriate channels.' },
      { kind: 'p', text: 'Continued use of Procur after an updated policy becomes effective constitutes acknowledgement of the revised policy, subject to applicable law.' },
    ],
  },
  {
    id: 'grievance',
    number: '15',
    title: 'Grievance Officer and Contact Details',
    blocks: [
      { kind: 'p', text: 'For privacy questions, correction requests, complaints or grievances, contact:' },
      // Grievance card is rendered separately (special layout) after this section.
      { kind: 'p', text: 'Users should include their registered contact details and a clear description of the request or grievance. We will review and respond within the period required under applicable law.' },
    ],
  },
]

export const GRIEVANCE_OFFICER = {
  name: 'Devottam Siddharth',
  role: 'Grievance Officer',
  legalName: 'Oneoto India',
  brand: 'Procur',
  gstin: '29FRZPS8738C3ZP',
  email: 'D@procur.in',
  phone: '+91 82170 66062',
  address: 'SY. No. 73, Opposite Madhava Motors, Virgonagar Post, Hirandahalli, Bengaluru, Karnataka – 560049, India',
  hours: 'Monday–Saturday, 10:00 AM–6:00 PM IST',
}

export const FOOTER_LEGAL_NOTICE = [
  'Oneoto India, operating under the brand name Procur',
  'GSTIN: 29FRZPS8738C3ZP',
  'SY. No. 73, Opposite Madhava Motors, Virgonagar Post, Hirandahalli, Bengaluru, Karnataka – 560049, India',
  'Email: D@procur.in',
  'Phone/WhatsApp: +91 82170 66062',
]
