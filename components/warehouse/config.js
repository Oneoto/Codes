import {
  Zap, Truck, Shield, IndianRupee, BarChart3, MapPin, ThermometerSnowflake,
  ScanBarcode, PackageCheck, Boxes, Building2, Rocket, Clock, Layers,
} from 'lucide-react'

export const BENEFITS = [
  { Icon: Zap,        title: 'Hyperlocal 30-min SLA', body: 'Every Procur warehouse is Procur-Express-enabled. Your SKUs are 30 minutes away from any retailer within a 100 sq km radius.' },
  { Icon: IndianRupee,title: 'Zero lock-in pricing',  body: 'Pay per SKU per day. No security deposit. No monthly minimums. Scale up or down whenever you like.' },
  { Icon: Shield,     title: 'Insured storage',       body: 'Every unit is covered under our all-risk policy up to ₹50/unit. Automatic. No paperwork from your side.' },
  { Icon: BarChart3,  title: 'Live inventory feed',   body: 'A realtime dashboard shows on-hand quantity, reserved units, and reconciled ledger — exportable to any ERP.' },
]

export const HOW_STEPS = [
  { Icon: Truck,        title: 'Ship inventory in',     body: 'Book a free inbound slot. We’ll pick up from your factory or accept your shipment at the warehouse dock.' },
  { Icon: ScanBarcode,  title: 'We onboard & barcode',  body: 'Every SKU gets scanned, weighed, photographed, and racked. QC-checked cartons only.' },
  { Icon: Boxes,        title: 'You go live on Procur', body: 'Your listings on the marketplace auto-flip to \u201cShip from Procur Warehouse\u201d — unlocking Express delivery.' },
  { Icon: PackageCheck, title: 'Orders picked & shipped', body: 'Retailer places order → we pick, pack, ship, and reconcile. You watch it all live.' },
]

export const FEATURES = [
  { Icon: Layers,             title: 'Multi-city footprint',    body: 'One SKU can live across 12 warehouses simultaneously. Buyers always ship from the closest node.' },
  { Icon: ScanBarcode,        title: 'Barcode-scan picking',    body: '99.4% pick accuracy verified via SKU-level barcode capture at every touchpoint.' },
  { Icon: BarChart3,          title: 'Realtime dashboards',     body: 'Inbound, on-hand, reserved, in-transit, delivered — live counts refreshed every 60 seconds.' },
  { Icon: PackageCheck,       title: 'QC at inbound',           body: 'Every carton is opened, spot-checked, and photographed. Damaged units flagged before they reach a retailer.' },
  { Icon: ThermometerSnowflake, title: 'Climate-controlled',    body: 'Leather & premium synthetics stored in 18-24°C zones. No warping, no moisture damage.' },
  { Icon: Building2,          title: 'Own & partner facilities',body: 'Procur-owned hubs + audited 3PL partners. Your fulfillment SLA is the same across the network.' },
]

export const CITIES = [
  { name: 'Delhi NCR',   zone: 'Sonipat + Bhiwadi',        status: 'live' },
  { name: 'Mumbai',      zone: 'Bhiwandi · Panvel',   status: 'live' },
  { name: 'Bengaluru',   zone: 'Bommasandra + Hoskote',    status: 'live' },
  { name: 'Hyderabad',   zone: 'Medchal',                  status: 'live' },
  { name: 'Chennai',     zone: 'Sriperumbudur',            status: 'live' },
  { name: 'Kolkata',     zone: 'Dankuni',                  status: 'live' },
  { name: 'Ahmedabad',   zone: 'Aslali',                   status: 'live' },
  { name: 'Pune',        zone: 'Chakan',                   status: 'live' },
  { name: 'Jaipur',      zone: 'Kaladera',                 status: 'live' },
  { name: 'Lucknow',     zone: 'Sarojini Nagar',           status: 'live' },
  { name: 'Chandigarh',  zone: 'Zirakpur',                 status: 'live' },
  { name: 'Kanpur',      zone: 'Panki',                    status: 'live' },
  { name: 'Indore',      zone: 'Pithampur',                status: 'soon' },
  { name: 'Bhubaneswar', zone: 'Khordha',                  status: 'soon' },
  { name: 'Coimbatore',  zone: 'Sulur',                    status: 'soon' },
  { name: 'Nagpur',      zone: 'MIHAN',                    status: 'soon' },
]

export const PRICING = [
  {
    tag: 'Starter',
    title: 'Launchpad',
    price: '₹0.60',
    unit: '/ SKU / day',
    featured: false,
    features: [
      'Up to 500 SKUs',
      'Barcoded inbound + racking',
      'Live dashboard access',
      'Standard 24-hr dispatch SLA',
      'Free onboarding',
    ],
  },
  {
    tag: 'Most popular',
    title: 'Growth',
    price: '₹0.40',
    unit: '/ SKU / day',
    featured: true,
    features: [
      'Up to 5,000 SKUs',
      'Same-day dispatch SLA',
      'Procur Express eligible',
      'Priority inbound slots',
      'Dedicated account manager',
      'ERP webhook integration',
    ],
  },
  {
    tag: 'Scale',
    title: 'Enterprise',
    price: 'Custom',
    unit: 'billed monthly',
    featured: false,
    features: [
      'Unlimited SKUs',
      'Multi-city distribution',
      'Kitting + bundling',
      'Dedicated racks / cages',
      'Custom SLAs & reporting',
      'On-site brand team pass',
    ],
  },
]

export const TESTIMONIALS = [
  {
    quote:  'Ship-from-Procur cut our per-order fulfillment cost by 34% and doubled our repeat-order rate. Retailers now expect their delivery the same afternoon.',
    name:   'Rajat Aggarwal',
    role:   'Founder, Steppe & Stride',
  },
  {
    quote:  'Onboarding took 4 days. The inventory dashboard is genuinely realtime — we’ve retired our old ERP module for warehouses entirely.',
    name:   'Priya Menon',
    role:   'Operations Lead, Kolham Footwear',
  },
  {
    quote:  'The barcode-scan picking has taken our returns rate from 4.2% to under 1%. The QC-at-inbound catches things we would have shipped ourselves.',
    name:   'Vikram Shah',
    role:   'Founder, TerraStep',
  },
]

export const FAQ = [
  { q: 'How quickly can I go live?', a: 'Most brands are live within 72 hours of the first inbound shipment reaching our dock. Onboarding, barcoding, and rack assignment happen on the same day of receipt.' },
  { q: 'What are the storage charges?', a: 'Pricing is per SKU per day, starting at ₹0.40/SKU/day for the Growth plan. There’s no security deposit or monthly minimum — you only pay for what you store.' },
  { q: 'Does Procur ship the orders too?', a: 'Yes. Every warehouse is co-located with the Procur Express fleet. Orders can be shipped in 30 minutes (hyperlocal) or same-day for cross-city.' },
  { q: 'What if I already use another 3PL?', a: 'We migrate your existing SKUs at no cost. You can also run a hybrid setup — keep some SKUs elsewhere and store others with Procur to A/B test performance.' },
  { q: 'Is my inventory insured?', a: 'Yes. Every unit is covered under our all-risk policy up to ₹50/unit with zero paperwork from your side. Larger coverage available on request.' },
  { q: 'Can I visit the warehouse?', a: 'Absolutely. Growth-tier brands and above get on-site brand-team passes. Book a walkthrough with your dedicated account manager.' },
]
