/**
 * Static content for the /community page.
 * Kept as a plain data module so both the client UI and the sr-only SEO
 * fallback in the server page can consume the same source of truth.
 */
import {
  Factory, Store, Sparkles, Users2, Warehouse, Briefcase,
  Handshake, BookOpen, CalendarDays, GitBranch, Rocket, HelpCircle,
  Link2, Lightbulb, TrendingUp, MessagesSquare,
} from 'lucide-react'

export const AUDIENCES = [
  { key: 'manufacturers', Icon: Factory,  title: 'Manufacturers',                 body: 'Connect with retailers and brands, understand market demand and discover new distribution opportunities.' },
  { key: 'retailers',     Icon: Store,    title: 'Retailers',                     body: 'Discover products, learn from other retailers and build stronger supplier relationships.' },
  { key: 'd2c',           Icon: Rocket,   title: 'D2C Brands',                    body: 'Access conversations around sourcing, fulfilment, customer acquisition and scalable operations.' },
  { key: 'creators',      Icon: Sparkles, title: 'Creators',                      body: 'Connect with brands, explore collaboration opportunities and create meaningful commerce content.' },
  { key: 'warehouse',     Icon: Warehouse,title: 'Warehouse and Logistics Partners', body: 'Exchange operational knowledge and discover fulfilment and delivery partnerships.' },
  { key: 'professionals', Icon: Briefcase,title: 'Industry Professionals',         body: 'Join discussions about technology, data, marketing, supply chains and the future of Indian commerce.' },
]

export const BENEFITS = [
  { Icon: Handshake,       title: 'Business Connections',     body: 'Meet potential manufacturers, retailers, brands, creators and service partners.' },
  { Icon: BookOpen,        title: 'Knowledge Sharing',        body: 'Learn from practical insights, business experiences and industry discussions.' },
  { Icon: CalendarDays,    title: 'Events and Workshops',     body: 'Discover upcoming webinars, meetups, product sessions and expert conversations.' },
  { Icon: GitBranch,       title: 'Collaboration Opportunities', body: 'Explore partnerships, campaigns, sourcing opportunities and creator collaborations.' },
  { Icon: Rocket,          title: 'Early Product Access',     body: 'Learn about eligible Procur features, programmes and product updates before wider release.' },
  { Icon: MessagesSquare,  title: 'Community Support',        body: 'Exchange questions, solutions and useful resources with other members.' },
]

export const PILLARS = [
  { key: 'connect',    Icon: Link2,      title: 'Connect',     body: 'Create meaningful relationships across India’s commerce ecosystem.' },
  { key: 'learn',      Icon: Lightbulb,  title: 'Learn',       body: 'Share practical knowledge about sourcing, retail, marketing, technology and operations.' },
  { key: 'collaborate',Icon: Handshake,  title: 'Collaborate', body: 'Discover opportunities to work with businesses, creators and service partners.' },
  { key: 'grow',       Icon: TrendingUp, title: 'Grow',        body: 'Apply shared knowledge and connections to make better business decisions.' },
]

/**
 * Programme cards. The `interest` value must match one of the entries in
 * PRIMARY_INTERESTS on the backend so the “Express Interest” button can
 * automatically preselect the correct dropdown in the registration form.
 */
export const PROGRAMMES = [
  { key: 'founders',       title: 'Founder and Business Conversations', interest: 'Business Connections',
    body: 'Practical conversations with manufacturers, retailers, brand builders and commerce professionals.' },
  { key: 'retail',         title: 'Retail Growth Sessions',            interest: 'Retail Growth',
    body: 'Discussions about product selection, merchandising, pricing, customer acquisition and store growth.' },
  { key: 'manufacturer',   title: 'Manufacturer Connect',              interest: 'Manufacturer Connect',
    body: 'Opportunities for manufacturers to understand buyer needs and build stronger market relationships.' },
  { key: 'creator-brand',  title: 'Creator and Brand Connect',         interest: 'Creator and Brand Connect',
    body: 'Sessions and introductions that help eligible creators and brands explore collaboration.' },
  { key: 'warehousing',    title: 'Warehousing and Fulfilment Workshops', interest: 'Warehousing and Fulfilment',
    body: 'Knowledge sessions covering inventory, order fulfilment, returns and operational efficiency.' },
  { key: 'tech-data',      title: 'Technology and Data Talks',         interest: 'Technology and Data',
    body: 'Conversations about AI, product discovery, forecasting, automation and commerce technology.' },
]

export const GUIDELINES = [
  'Be respectful and professional.',
  'Share accurate and useful information.',
  'Do not post spam or unsolicited promotions.',
  'Protect confidential and personal information.',
  'Respect intellectual-property rights.',
  'Do not promote counterfeit, unlawful or unsafe products.',
  'Disclose relevant business relationships when recommending services.',
  'Report suspicious or inappropriate behaviour to Procur.',
]

export const FAQS = [
  { q: 'Who can join the Procur Community?',
    a: 'Manufacturers, retailers, D2C brands, creators, warehouse and logistics partners, industry professionals, students and others interested in commerce may submit a registration.' },
  { q: 'Is joining the community free?',
    a: 'There is currently no fee to submit a community registration. Specific future events, services or programmes may have separate eligibility requirements or charges that will be disclosed before registration.' },
  { q: 'Does joining guarantee business leads or partnerships?',
    a: 'No. Procur creates opportunities for discovery, learning and connection but does not guarantee sales, leads, collaborations or commercial outcomes.' },
  { q: 'How will Procur contact me?',
    a: 'Procur may use the email address or phone number provided to communicate relevant community updates, opportunities and event information, subject to your consent and the Privacy Policy.' },
  { q: 'Can creators join the community?',
    a: 'Yes. Creators may join the community and express interest in creator-brand conversations and eligible Creator Connect opportunities.' },
  { q: 'Can I leave the community?',
    a: 'Yes. You may request removal from community communications by contacting D@procur.in or using an available unsubscribe option.' },
]

export const CONTACT = {
  legalName: 'Oneoto India',
  brand:     'Procur',
  gstin:     '29FRZPS87383ZL',
  email:     'D@procur.in',
  phone:     '+91 82170 66062',
  address:   'SY. No. 73, Opposite Madhava Motors, Virgonagar Post, Hirandahalli, Bengaluru, Karnataka – 560049, India',
  hours:     'Monday–Saturday, 10:00 AM–6:00 PM IST',
}

export const MEMBER_TYPES = [
  'Manufacturer', 'Retailer', 'D2C Brand', 'Creator',
  'Warehouse Partner', 'Logistics Partner', 'Industry Professional', 'Student', 'Other',
]
export const PRIMARY_INTERESTS = [
  'Business Connections', 'Manufacturer Connect', 'Retail Growth',
  'Creator and Brand Connect', 'Warehousing and Fulfilment', 'Marketing',
  'Technology and Data', 'Events and Workshops', 'General Community Updates',
]
export const EXPERIENCE_STAGES = [
  'Exploring an Idea', 'Early Stage', 'Growing', 'Established',
  'Industry Professional', 'Student or Learner',
]
