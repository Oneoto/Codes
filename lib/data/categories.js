import { Zap, Footprints, Briefcase, GraduationCap, Sparkles, Baby, Sun, Waves, Flame, HardHat } from 'lucide-react'

export const CATEGORIES = [
  { slug: 'sports-shoes',    name: 'Sports Shoes',      description: 'Performance & Comfort',    image: '/images/categories/sports-shoes.jpg',    icon: Zap,           accent: 'from-blue-500 to-cyan-500' },
  { slug: 'casual-shoes',    name: 'Casual Shoes',      description: 'Everyday Comfort',         image: '/images/categories/casual-shoes.jpg',    icon: Footprints,    accent: 'from-indigo-500 to-purple-500' },
  { slug: 'formal-shoes',    name: 'Formal Shoes',      description: 'Professional & Elegant',   image: '/images/categories/formal-shoes.jpg',    icon: Briefcase,     accent: 'from-slate-700 to-slate-900' },
  { slug: 'school-shoes',    name: 'School Shoes',      description: 'Durable & Comfortable',    image: '/images/categories/school-shoes.jpg',    icon: GraduationCap, accent: 'from-amber-500 to-orange-500' },
  { slug: 'sandals',         name: 'Sandals',           description: 'Stylish & Breathable',     image: '/images/categories/sandals.jpg',         icon: Sun,           accent: 'from-yellow-500 to-amber-500' },
  { slug: 'slippers',        name: 'Slippers',          description: 'Lightweight & Durable',    image: '/images/categories/slippers.jpg',        icon: Waves,         accent: 'from-sky-500 to-blue-500' },
  { slug: 'safety-shoes',    name: 'Safety Shoes',      description: 'Protection & Safety',      image: '/images/categories/safety-shoes.jpg',    icon: HardHat,       accent: 'from-yellow-600 to-yellow-800' },
  { slug: 'boots',           name: 'Boots',             description: 'Rugged & Durable',         image: '/images/categories/boots.jpg',           icon: Flame,         accent: 'from-red-500 to-orange-600' },
  { slug: 'kids-footwear',   name: 'Kids Footwear',     description: 'Fun & Comfortable',        image: '/images/categories/kids-footwear.jpg',   icon: Baby,          accent: 'from-teal-500 to-emerald-500' },
  { slug: 'womens-footwear', name: "Women's Footwear",  description: 'Elegant & Stylish',        image: '/images/categories/womens-footwear.jpg', icon: Sparkles,      accent: 'from-pink-500 to-rose-500' },
]
