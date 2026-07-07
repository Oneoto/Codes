/**
 * Retailer navigation config. Central source of truth so future sprints can
 * add badges (RFQ count, unread messages) without touching layout code.
 */
import {
  LayoutDashboard, Compass, Factory, FileText, ShoppingCart, Heart,
  MessageSquare, Bell, Receipt, Wallet, BarChart3, Settings
} from 'lucide-react'

export const RETAILER_NAV = [
  { key: 'dashboard',   label: 'Dashboard',        icon: LayoutDashboard, href: '/retailer/dashboard',       group: 'main' },
  { key: 'explore',     label: 'Explore Products', icon: Compass,         href: '/retailer/explore',         group: 'main' },
  { key: 'manufacturers', label: 'Manufacturers',  icon: Factory,         href: '/retailer/manufacturers',   group: 'main' },
  { key: 'rfqs',        label: 'RFQs',             icon: FileText,        href: '/retailer/rfqs',            group: 'main',  badge: 3 },
  { key: 'orders',      label: 'Orders',           icon: ShoppingCart,    href: '/retailer/orders',          group: 'main' },
  { key: 'wishlist',    label: 'Wishlist',         icon: Heart,           href: '/retailer/wishlist',        group: 'main' },
  { key: 'messages',    label: 'Messages',         icon: MessageSquare,   href: '/retailer/messages',        group: 'engage', badge: 5 },
  { key: 'notifications', label: 'Notifications',  icon: Bell,            href: '/retailer/notifications',   group: 'engage' },
  { key: 'invoices',    label: 'Invoices',         icon: Receipt,         href: '/retailer/invoices',        group: 'finance' },
  { key: 'wallet',      label: 'Wallet',           icon: Wallet,          href: '/retailer/wallet',          group: 'finance' },
  { key: 'reports',     label: 'Reports',          icon: BarChart3,       href: '/retailer/reports',         group: 'finance' },
  { key: 'settings',    label: 'Settings',         icon: Settings,        href: '/retailer/settings',        group: 'footer' },
]
