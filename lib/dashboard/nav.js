/**
 * Retailer navigation config. Central source of truth so future sprints can
 * add badges (RFQ count, unread messages) without touching layout code.
 *
 * Kept intentionally lean — 6 primary items + Settings (footer). Logout is
 * rendered as a separate action button by the Sidebar component.
 */
import {
  LayoutDashboard, Compass, ShoppingCart, Receipt, BarChart3, Settings,
} from 'lucide-react'

export const RETAILER_NAV = [
  { key: 'dashboard', label: 'Dashboard',        icon: LayoutDashboard, href: '/retailer/dashboard', group: 'main' },
  { key: 'explore',   label: 'Explore Products', icon: Compass,         href: '/retailer/explore',   group: 'main' },
  { key: 'orders',    label: 'Order History',    icon: ShoppingCart,    href: '/retailer/orders',    group: 'main' },
  { key: 'invoices',  label: 'Invoices',         icon: Receipt,         href: '/retailer/invoices',  group: 'main' },
  { key: 'reports',   label: 'Reports',          icon: BarChart3,       href: '/retailer/reports',   group: 'main' },
  { key: 'settings',  label: 'Settings',         icon: Settings,        href: '/retailer/settings',  group: 'footer' },
]
