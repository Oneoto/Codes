/**
 * Shared config for the Creator Connect landing page — pure data.
 * Keeps copy + option lists in one place so subsequent design tweaks don't
 * require code changes elsewhere.
 */
import {
  Target, TrendingUp, Sparkles, IndianRupee, BadgeCheck,
  Palette, PackageOpen, Star, GraduationCap, LifeBuoy, Rocket,
  Instagram, Youtube, Camera, Video, Users, MapPin, Shirt,
  ShoppingBag, ClipboardCheck, Handshake,
} from 'lucide-react'

export const WHY_JOIN = [
  { key: 'campaigns', icon: Target, tone: 'bg-blue-100 text-blue-700',
    title: 'Authentic Brand Campaigns',
    body: 'Work directly with verified footwear manufacturers — no middlemen, no ghosting.' },
  { key: 'brand', icon: TrendingUp, tone: 'bg-amber-100 text-amber-700',
    title: 'Grow Your Creator Brand',
    body: 'Build your portfolio while working with real businesses that reward great content.' },
  { key: 'longterm', icon: Handshake, tone: 'bg-emerald-100 text-emerald-700',
    title: 'Long-Term Partnerships',
    body: 'Get repeat collaborations instead of one-time projects.' },
  { key: 'community', icon: Sparkles, tone: 'bg-purple-100 text-purple-700',
    title: 'Exclusive Creator Community',
    body: 'Join a network of creators growing together — workshops, drops, meetups.' },
]

export const BENEFITS = [
  { icon: IndianRupee,     title: 'Get Paid Fairly',           body: 'Transparent payments for approved campaigns.' },
  { icon: Palette,         title: 'Build Your Portfolio',     body: 'Create a professional portfolio visible to brands.' },
  { icon: BadgeCheck,      title: 'Verified Creator Badge',   body: 'Increase trust with a verified creator profile.' },
  { icon: PackageOpen,     title: 'Early Product Access',     body: 'Receive products before launch for reviews and content.' },
  { icon: Star,            title: 'Priority Campaign Access', body: 'Top-performing creators receive premium invitations first.' },
  { icon: GraduationCap,   title: 'Learning Resources',       body: 'Workshops, guides, and creator best practices.' },
  { icon: LifeBuoy,        title: 'Dedicated Support',        body: 'Help from the Procur Creator Success Team.' },
  { icon: Rocket,          title: 'Grow With Brands',         body: 'Build long-term relationships — not one-off gigs.' },
]

export const HOW_IT_WORKS = [
  { step: 1, title: 'Apply',        body: 'Fill your creator profile in under 5 minutes.', icon: ClipboardCheck },
  { step: 2, title: 'Verification', body: 'Our team reviews your profile within 2–3 days.', icon: BadgeCheck },
  { step: 3, title: 'Get Matched',  body: 'Receive campaign invitations that fit your niche.', icon: Handshake },
  { step: 4, title: 'Create & Earn', body: 'Collaborate with brands and grow your creator business.', icon: TrendingUp },
]

export const CREATOR_CATEGORIES = [
  { value: 'instagram_creator',    label: 'Instagram Creator',    icon: Instagram, tone: 'from-pink-500 to-fuchsia-500',    body: 'Reels, stories, and carousel storytelling.' },
  { value: 'youtube_creator',      label: 'YouTube Creator',      icon: Youtube,   tone: 'from-red-500 to-rose-600',         body: 'Long-form reviews and vlogs.' },
  { value: 'ugc_creator',          label: 'UGC Creator',          icon: Video,     tone: 'from-emerald-500 to-teal-600',     body: 'Authentic user-generated content for brands.' },
  { value: 'fashion_influencer',   label: 'Fashion Influencer',   icon: Shirt,     tone: 'from-purple-500 to-violet-600',    body: 'Trend-driven style storytelling.' },
  { value: 'sneaker_reviewer',     label: 'Sneaker Reviewer',     icon: ShoppingBag,tone: 'from-slate-700 to-slate-900',     body: 'On-foot, unboxing, and detail-shot reviews.' },
  { value: 'product_photographer', label: 'Product Photographer', icon: Camera,    tone: 'from-cyan-500 to-blue-600',        body: 'Studio and lifestyle product photography.' },
  { value: 'videographer',         label: 'Videographer',         icon: Video,     tone: 'from-orange-500 to-amber-600',     body: 'Editorial and campaign film production.' },
  { value: 'lifestyle_creator',    label: 'Lifestyle Creator',    icon: Sparkles,  tone: 'from-lime-500 to-emerald-600',     body: 'Daily-life and aspirational storytelling.' },
  { value: 'micro_influencer',     label: 'Micro Influencer',     icon: Users,     tone: 'from-blue-500 to-indigo-600',      body: '5K–100K community with high engagement.' },
  { value: 'regional_creator',     label: 'Regional Creator',     icon: MapPin,    tone: 'from-yellow-500 to-orange-600',    body: 'Local language and hyper-local audience.' },
]

export const PLATFORM_OPTIONS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube',   label: 'YouTube' },
  { value: 'facebook',  label: 'Facebook' },
  { value: 'linkedin',  label: 'LinkedIn' },
  { value: 'other',     label: 'Other' },
]

export const LANGUAGE_OPTIONS = [
  'English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam',
  'Bengali', 'Gujarati', 'Punjabi', 'Urdu', 'Odia', 'Assamese', 'Other',
]

export const FAQS = [
  { q: 'Who can join Procur Creator Connect?',
    a: 'Any content creator working across footwear, fashion, lifestyle, or product review niches can apply. We accept Instagram, YouTube, UGC, and photo/video creators of any size — as long as your content is original and audience is real.' },
  { q: 'How do campaigns work?',
    a: 'Once approved, you’ll get invited to brand campaigns that fit your niche and audience. You can accept, negotiate, or pass. Every campaign includes clear brief, deliverables, timelines, and payment terms up-front.' },
  { q: 'How will I get paid?',
    a: 'Approved campaigns are paid out to your registered bank account within 7 business days of content approval by the brand. Every campaign includes a milestone-based payout schedule so you’re never left waiting.' },
  { q: 'How do brands contact me?',
    a: 'Brands see your verified Procur creator profile and can send campaign invitations through our platform. You’ll get email + in-app notifications; brands cannot see your personal contact until you accept an invitation.' },
  { q: 'Do I need a minimum number of followers?',
    a: 'No hard minimum. We index on authenticity, engagement, and content quality — not raw follower count. Micro-creators with strong niche communities are actively preferred by many of our brand partners.' },
  { q: 'Can micro creators join?',
    a: 'Absolutely. Micro creators (5K–100K) are one of the highest-performing tiers on Procur — you’ll often get more invitations than large accounts because brands love your engagement rates.' },
]
