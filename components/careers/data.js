/**
 * Careers data — keep in sync with visible page content AND JobPosting JSON-LD.
 * Compensation format follows "Up to ₹X LPA" as requested (no unsupported range).
 */
export const HIRING_EMAIL = 'D@procur.in'
export const COMPANY = {
  legalName: 'Oneoto India',
  brand:     'Procur',
  gstin:     '29FRZPS8738C3ZP',
  address:   'SY. No. 73, Opposite Madhava Motors, Virgonagar Post, Hirandahalli, Bengaluru, Karnataka – 560049, India',
  city:      'Bengaluru',
  region:    'Karnataka',
  country:   'India',
  postalCode:'560049',
  phone:     '+91 82170 66062',
}

const APPLY_BODY = (title) =>
`Hello Procur Hiring Team,

I would like to apply for the ${title} position.

Name:
Phone Number:
Current Location:
Total Experience:
Current Company:
Current CTC:
Expected CTC:
Notice Period:
LinkedIn Profile:

I have attached my updated resume for your consideration.

Regards,
[Candidate Name]`

export const GENERAL_BODY =
`Hello Procur Hiring Team,

I am interested in exploring career opportunities at Procur.

Area of Interest:
Current Role:
Total Experience:
Current Location:
LinkedIn Profile:

I have attached my updated resume for your consideration.

Regards,
[Candidate Name]`

export function buildMailto(subject, body) {
  const params = new URLSearchParams()
  params.set('subject', subject)
  if (body) params.set('body', body)
  // URLSearchParams uses '+' for spaces; mail clients accept both, but %20 is safer.
  return `mailto:${HIRING_EMAIL}?${params.toString().replace(/\+/g, '%20')}`
}

export const JOBS = [
  {
    id: 'business-development-manager',
    title: 'Business Development Manager',
    department: 'Business Development',
    experience: '3–4 years',
    workMode: 'Work from Office',
    location: 'Bengaluru, Karnataka',
    compensation: 'Up to ₹12 LPA',
    compensationMax: 1200000,
    employmentType: 'Full-time',
    employmentTypeCode: 'FULL_TIME',
    description:
      'Drive Procur’s business growth by building relationships with manufacturers, retailers, D2C brands and strategic partners.',
    subject: 'Application for Business Development Manager - Procur',
    get mailto() { return buildMailto(this.subject, APPLY_BODY(this.title)) },
    responsibilities: [
      'Identify and develop new B2B business opportunities.',
      'Onboard manufacturers, retailers and D2C brands.',
      'Build and maintain a qualified sales pipeline.',
      'Conduct product and service presentations.',
      'Understand customer requirements and recommend appropriate Procur solutions.',
      'Negotiate commercial terms and close partnerships.',
      'Maintain accurate sales and customer records.',
      'Collaborate with marketing, operations and leadership teams.',
      'Track revenue, conversion and account-growth targets.',
    ],
    skills: [
      '3–4 years of experience in B2B sales or business development.',
      'Strong communication, negotiation and presentation skills.',
      'Experience working with manufacturers, retailers, logistics, SaaS, e-commerce or D2C brands is preferred.',
      'Ability to independently manage leads and commercial discussions.',
      'Comfortable working in a fast-moving startup environment.',
    ],
  },
  {
    id: 'marketing-manager',
    title: 'Marketing Manager',
    department: 'Marketing',
    experience: '3–4 years',
    workMode: 'Work from Office',
    location: 'Bengaluru, Karnataka',
    compensation: 'Up to ₹12 LPA',
    compensationMax: 1200000,
    employmentType: 'Full-time',
    employmentTypeCode: 'FULL_TIME',
    description:
      'Build Procur’s brand and drive measurable customer acquisition across manufacturers, retailers, brands and logistics customers.',
    subject: 'Application for Marketing Manager - Procur',
    get mailto() { return buildMailto(this.subject, APPLY_BODY(this.title)) },
    responsibilities: [
      'Develop and execute Procur’s marketing strategy.',
      'Plan campaigns across digital, social media, content and offline channels.',
      'Create campaigns for manufacturers, retailers and D2C brands.',
      'Manage lead-generation and brand-awareness initiatives.',
      'Coordinate website, SEO, email and social-media content.',
      'Measure campaign performance, customer acquisition and conversions.',
      'Work with sales teams to improve lead quality.',
      'Coordinate creators, designers and external partners.',
      'Maintain a consistent Procur brand voice across channels.',
    ],
    skills: [
      '3–4 years of experience in marketing or growth.',
      'Experience with B2B, SaaS, e-commerce, logistics or startup marketing is preferred.',
      'Strong understanding of digital campaigns, content and performance measurement.',
      'Excellent written and verbal communication.',
      'Ability to convert business goals into practical campaigns.',
    ],
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    department: 'Data and Technology',
    experience: '3–4 years',
    workMode: 'Work from Office',
    location: 'Bengaluru, Karnataka',
    compensation: 'Up to ₹22 LPA',
    compensationMax: 2200000,
    employmentType: 'Full-time',
    employmentTypeCode: 'FULL_TIME',
    description:
      'Build data products and intelligent systems that improve product discovery, demand forecasting, inventory decisions and delivery operations.',
    subject: 'Application for Data Scientist - Procur',
    get mailto() { return buildMailto(this.subject, APPLY_BODY(this.title)) },
    responsibilities: [
      'Develop machine-learning and statistical models.',
      'Build demand-forecasting and inventory-planning solutions.',
      'Develop product recommendation and ranking systems.',
      'Analyse marketplace, warehouse and delivery data.',
      'Create predictive models for customer and operational outcomes.',
      'Work with engineering teams to deploy models into production.',
      'Design experiments and evaluate model performance.',
      'Build clear dashboards and reports for business teams.',
      'Maintain model documentation, monitoring and data-quality standards.',
    ],
    skills: [
      '3–4 years of professional data-science experience.',
      'Strong knowledge of Python, SQL, statistics and machine learning.',
      'Experience with forecasting, recommendation systems or optimisation is preferred.',
      'Experience deploying models into production environments.',
      'Ability to communicate technical findings to non-technical teams.',
      'Experience with marketplace, e-commerce, logistics or supply-chain data is an advantage.',
    ],
  },
]

export const GENERAL_MAILTO = buildMailto('General Career Application at Procur', GENERAL_BODY)
export const RESUME_MAILTO  = buildMailto('Career Application at Procur', '')
