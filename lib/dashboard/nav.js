/**
 * Retailer navigation config. Central source of truth so future sprints can
 * add badges (RFQ count, unread messages) without touching layout code.
 *
 * Kept intentionally lean — 6 primary items + Settings (footer). Logout is
 * rendered as a separate action button by the Sidebar component.
 */
import {
  LayoutDashboard, Compass, ShoppingCart, Receipt, BarChart3, Settings,
  Package, Upload, ClipboardList, Wallet, Users, Megaphone, Sparkles, Warehouse, Users2, Activity, Layers, Store, Shield, Star, LifeBuoy, Truck, UserCog,
  Inbox, BadgePercent,
} from 'lucide-react'

export const RETAILER_NAV = [
  { key: 'dashboard',    label: 'Dashboard',           icon: LayoutDashboard, href: '/retailer/dashboard',      group: 'main' },
  { key: 'explore',      label: 'Explore Products',    icon: Compass,         href: '/retailer/explore',        group: 'main' },
  { key: 'orders',       label: 'Order History',       icon: ShoppingCart,    href: '/retailer/orders',         group: 'main' },
  { key: 'invoices',     label: 'Invoices',            icon: Receipt,         href: '/retailer/invoices',       group: 'main' },
  { key: 'requirement',  label: 'Submit Requirement',  icon: Inbox,           href: '/submit-requirement',      group: 'main' },
  { key: 'reports',      label: 'Reports',             icon: BarChart3,       href: '/retailer/reports',        group: 'main' },
  { key: 'settings',     label: 'Settings',            icon: Settings,        href: '/retailer/settings',       group: 'footer' },
]

export const SELLER_NAV = [
  { key: 'dashboard',    label: 'Dashboard',          icon: LayoutDashboard, href: '/seller/dashboard',          group: 'main' },
  { key: 'my-products',  label: 'My Products',        icon: Layers,          href: '/seller/products',           group: 'main' },
  { key: 'add-single',   label: 'Add Single Product', icon: Package,         href: '/seller/products/new-single', group: 'main' },
  { key: 'add-bulk',     label: 'Add Bulk Product',   icon: Upload,          href: '/seller/products/new-bulk',   group: 'main' },
  { key: 'orders',       label: 'Order Details',      icon: ClipboardList,   href: '/seller/orders',              group: 'main' },
  { key: 'payouts',      label: 'Payouts',            icon: Wallet,          href: '/seller/payouts',             group: 'main' },
  { key: 'settings',     label: 'Settings',           icon: Settings,        href: '/seller/settings',            group: 'footer' },
]

export const ADMIN_NAV = [
  { key: 'dashboard', label: 'Dashboard',          icon: LayoutDashboard, href: '/admin/dashboard', group: 'main' },
  { key: 'users',     label: 'User Management',    icon: Users,           href: '/admin/users',     group: 'main' },
  { key: 'sub-admins', label: 'Sub-Admins',        icon: UserCog,         href: '/admin/sub-admins', group: 'main', superAdminOnly: true },
  { key: 'products',  label: 'Product Management', icon: Package,         href: '/admin/products',  group: 'main' },
  { key: 'orders',    label: 'Order Management',   icon: ClipboardList,   href: '/admin/orders',    group: 'main' },
  { key: 'requirements', label: 'Retailer Requirements', icon: Inbox,     href: '/admin/requirements', group: 'main' },
  { key: 'logistics', label: 'Logistics & Dispatch', icon: Truck,        href: '/admin/logistics', group: 'main' },
  { key: 'creators',  label: 'Creator Connect',    icon: Sparkles,        href: '/admin/creators',  group: 'main' },
  { key: 'warehouse', label: 'Warehouse Leads',    icon: Warehouse,       href: '/admin/warehouse', group: 'main' },
  { key: 'community', label: 'Community Members',  icon: Users2,          href: '/admin/community', group: 'main' },
  { key: 'reports',   label: 'Reports',            icon: BarChart3,       href: '/admin/reports',   group: 'main', superAdminOnly: true },
  { key: 'marketing', label: 'Marketing',          icon: Megaphone,       href: '/admin/marketing', group: 'main', superAdminOnly: true },
  { key: 'offers',    label: 'Offers Page',        icon: BadgePercent,    href: '/admin/offers',    group: 'main', superAdminOnly: true },
  { key: 'storefronts', label: 'Storefront Analytics', icon: Store,         href: '/admin/storefront-analytics', group: 'main', superAdminOnly: true },
  { key: 'featured',    label: 'Featured Brands',     icon: Star,          href: '/admin/featured-storefronts', group: 'main' },
  { key: 'audit-log',   label: 'Activity Audit Log',  icon: Shield,        href: '/admin/audit-log', group: 'main', superAdminOnly: true },
  { key: 'support',     label: 'Support Tickets',     icon: LifeBuoy,      href: '/admin/support-tickets', group: 'main' },
  { key: 'system-status', label: 'System Status',  icon: Activity,        href: '/admin/system-status', group: 'main', superAdminOnly: true },
  { key: 'settings',  label: 'Settings',           icon: Settings,        href: '/admin/settings',  group: 'footer', superAdminOnly: true },
]

/**
 * Given an admin session, return the sidebar items that user is allowed to
 * see. Sub-admins never see items flagged `superAdminOnly:true`.
 */
export function adminNavFor(role) {
  if (role === 'sub_admin') return ADMIN_NAV.filter((i) => !i.superAdminOnly)
  return ADMIN_NAV
}
